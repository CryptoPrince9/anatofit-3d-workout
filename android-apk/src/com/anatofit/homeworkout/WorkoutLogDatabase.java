package com.anatofit.homeworkout;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Native on-device SQLite workout journal. Every completed session is stored locally
 * (no account, no cloud) and powers the native History screen, streak stats and CSV export.
 */
public final class WorkoutLogDatabase extends SQLiteOpenHelper {

    private static final String DB_NAME = "anatofit_workouts.db";
    private static final int DB_VERSION = 1;
    private static final String T = "workouts";

    private static WorkoutLogDatabase instance;

    public static synchronized WorkoutLogDatabase get(Context ctx) {
        if (instance == null) {
            instance = new WorkoutLogDatabase(ctx.getApplicationContext());
        }
        return instance;
    }

    private WorkoutLogDatabase(Context ctx) {
        super(ctx, DB_NAME, null, DB_VERSION);
    }

    @Override
    public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE " + T + " ("
                + "id INTEGER PRIMARY KEY AUTOINCREMENT,"
                + "day_key TEXT NOT NULL,"
                + "title TEXT NOT NULL,"
                + "duration_sec INTEGER NOT NULL,"
                + "exercises INTEGER NOT NULL,"
                + "xp INTEGER NOT NULL,"
                + "created_at INTEGER NOT NULL)");
        db.execSQL("CREATE INDEX idx_workouts_day ON " + T + "(day_key)");
    }

    @Override
    public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) {
        // v1 schema only.
    }

    public static String dayKey(long millis) {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(millis);
    }

    public long logWorkout(String title, int durationSec, int exercises, int xp) {
        long now = System.currentTimeMillis();
        ContentValues v = new ContentValues();
        v.put("day_key", dayKey(now));
        v.put("title", (title == null || title.trim().isEmpty()) ? "Home Workout" : title.trim());
        v.put("duration_sec", Math.max(0, durationSec));
        v.put("exercises", Math.max(0, exercises));
        v.put("xp", Math.max(0, xp));
        v.put("created_at", now);
        return getWritableDatabase().insert(T, null, v);
    }

    public static final class Entry {
        public final long id;
        public final String dayKey;
        public final String title;
        public final int durationSec;
        public final int exercises;
        public final int xp;
        public final long createdAt;

        Entry(long id, String dayKey, String title, int durationSec, int exercises, int xp, long createdAt) {
            this.id = id;
            this.dayKey = dayKey;
            this.title = title;
            this.durationSec = durationSec;
            this.exercises = exercises;
            this.xp = xp;
            this.createdAt = createdAt;
        }
    }

    public List<Entry> recent(int limit) {
        List<Entry> out = new ArrayList<>();
        Cursor c = getReadableDatabase().query(T, null, null, null, null, null,
                "created_at DESC", String.valueOf(Math.max(1, limit)));
        try {
            while (c.moveToNext()) {
                out.add(new Entry(
                        c.getLong(c.getColumnIndexOrThrow("id")),
                        c.getString(c.getColumnIndexOrThrow("day_key")),
                        c.getString(c.getColumnIndexOrThrow("title")),
                        c.getInt(c.getColumnIndexOrThrow("duration_sec")),
                        c.getInt(c.getColumnIndexOrThrow("exercises")),
                        c.getInt(c.getColumnIndexOrThrow("xp")),
                        c.getLong(c.getColumnIndexOrThrow("created_at"))));
            }
        } finally {
            c.close();
        }
        return out;
    }

    public static final class Stats {
        public int totalWorkouts;
        public int totalMinutes;
        public int totalXp;
        public int currentStreak;
        public int bestStreak;
        public int last7Days;
    }

    public Stats stats() {
        Stats s = new Stats();
        Cursor c = getReadableDatabase().rawQuery(
                "SELECT COUNT(*), COALESCE(SUM(duration_sec),0), COALESCE(SUM(xp),0) FROM " + T, null);
        try {
            if (c.moveToFirst()) {
                s.totalWorkouts = c.getInt(0);
                s.totalMinutes = (int) Math.round(c.getLong(1) / 60.0);
                s.totalXp = c.getInt(2);
            }
        } finally {
            c.close();
        }

        Set<String> days = new HashSet<>();
        Cursor d = getReadableDatabase().rawQuery("SELECT DISTINCT day_key FROM " + T, null);
        try {
            while (d.moveToNext()) {
                days.add(d.getString(0));
            }
        } finally {
            d.close();
        }
        computeStreaks(days, Calendar.getInstance(), s);
        return s;
    }

    /** Pure streak computation (package-visible for unit testing). */
    static void computeStreaks(Set<String> days, Calendar today, Stats s) {
        Calendar cur = (Calendar) today.clone();
        if (!days.contains(dayKey(cur.getTimeInMillis()))) {
            cur.add(Calendar.DAY_OF_YEAR, -1); // streak survives until the end of today
        }
        int streak = 0;
        while (days.contains(dayKey(cur.getTimeInMillis()))) {
            streak++;
            cur.add(Calendar.DAY_OF_YEAR, -1);
        }
        s.currentStreak = streak;

        Calendar wk = (Calendar) today.clone();
        int last7 = 0;
        for (int i = 0; i < 7; i++) {
            if (days.contains(dayKey(wk.getTimeInMillis()))) last7++;
            wk.add(Calendar.DAY_OF_YEAR, -1);
        }
        s.last7Days = last7;

        List<String> sorted = new ArrayList<>(days);
        java.util.Collections.sort(sorted);
        int best = 0;
        int run = 0;
        String prev = null;
        SimpleDateFormat fmt = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        for (String k : sorted) {
            if (prev != null) {
                try {
                    Calendar p = Calendar.getInstance();
                    p.setTime(fmt.parse(prev));
                    p.add(Calendar.DAY_OF_YEAR, 1);
                    run = dayKey(p.getTimeInMillis()).equals(k) ? run + 1 : 1;
                } catch (Exception e) {
                    run = 1;
                }
            } else {
                run = 1;
            }
            best = Math.max(best, run);
            prev = k;
        }
        s.bestStreak = Math.max(best, streak);
    }

    public String historyJson(int limit) {
        JSONArray arr = new JSONArray();
        try {
            for (Entry e : recent(limit)) {
                JSONObject o = new JSONObject();
                o.put("id", e.id);
                o.put("day", e.dayKey);
                o.put("title", e.title);
                o.put("durationSec", e.durationSec);
                o.put("exercises", e.exercises);
                o.put("xp", e.xp);
                arr.put(o);
            }
        } catch (Exception ignored) {
        }
        return arr.toString();
    }

    public String toCsv() {
        StringBuilder sb = new StringBuilder("date,workout,duration_min,exercises,xp\n");
        for (Entry e : recent(10000)) {
            sb.append(e.dayKey).append(',')
                    .append('"').append(e.title.replace("\"", "'")).append('"').append(',')
                    .append(Math.round(e.durationSec / 60.0)).append(',')
                    .append(e.exercises).append(',')
                    .append(e.xp).append('\n');
        }
        return sb.toString();
    }
}
