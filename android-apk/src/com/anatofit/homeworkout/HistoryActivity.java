package com.anatofit.homeworkout;

import android.app.Activity;
import android.app.TimePickerDialog;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Switch;
import android.widget.TextView;
import android.widget.Toast;

import java.util.List;
import java.util.Locale;

/**
 * Pure native Android Activity displaying on-device SQLite workout stats,
 * daily AlarmManager reminder controls, workout history journal, and CSV/Share export.
 */
public final class HistoryActivity extends Activity {

    private LinearLayout contentContainer;
    private TextView reminderStatusView;
    private Switch reminderSwitch;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Window w = getWindow();
        if (w != null) {
            w.setStatusBarColor(Color.parseColor("#090B10"));
            w.setNavigationBarColor(Color.parseColor("#090B10"));
        }
        renderScreen();
    }

    @Override
    protected void onResume() {
        super.onResume();
        renderScreen();
    }

    private void renderScreen() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.parseColor("#090B10"));
        root.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        // Native header bar
        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setBackgroundColor(Color.parseColor("#121620"));
        header.setPadding(dp(14), dp(12), dp(14), dp(12));

        Button backBtn = pillButton("< Back", "#1A2030", "#FFFFFF");
        backBtn.setOnClickListener(v -> finish());
        header.addView(backBtn);

        TextView title = new TextView(this);
        title.setText("Workout Log & Reminders");
        title.setTextColor(Color.WHITE);
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 17);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        LinearLayout.LayoutParams titleLp = new LinearLayout.LayoutParams(
                0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        titleLp.setMargins(dp(12), 0, dp(8), 0);
        header.addView(title, titleLp);

        Button shareBtn = pillButton("Share", "#FF2A3C", "#FFFFFF");
        shareBtn.setOnClickListener(v -> shareStatsSummary());
        header.addView(shareBtn);
        root.addView(header);

        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        contentContainer = new LinearLayout(this);
        contentContainer.setOrientation(LinearLayout.VERTICAL);
        contentContainer.setPadding(dp(16), dp(16), dp(16), dp(24));
        scroll.addView(contentContainer);
        root.addView(scroll, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        WorkoutLogDatabase db = WorkoutLogDatabase.get(this);
        WorkoutLogDatabase.Stats stats = db.stats();

        // 1. Native Stats Grid Card
        LinearLayout statsCard = cardView("#121620", "#2A334A");
        statsCard.addView(sectionTitle("LOCAL SQLITE FITNESS STATS", "#22D3EE"));

        LinearLayout row1 = new LinearLayout(this);
        row1.setOrientation(LinearLayout.HORIZONTAL);
        row1.addView(metricTile(String.valueOf(stats.totalWorkouts), "Workouts"), weightLp(1f, 0, 0, dp(8), 0));
        row1.addView(metricTile(String.valueOf(stats.totalMinutes) + "m", "Trained"), weightLp(1f, 0, 0, dp(8), 0));
        row1.addView(metricTile(String.valueOf(stats.totalXp), "Total XP"), weightLp(1f, 0, 0, 0, 0));
        statsCard.addView(row1);

        LinearLayout row2 = new LinearLayout(this);
        row2.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams row2Lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        row2Lp.setMargins(0, dp(8), 0, 0);
        row2.addView(metricTile(String.valueOf(stats.currentStreak) + "d", "Streak"), weightLp(1f, 0, 0, dp(8), 0));
        row2.addView(metricTile(String.valueOf(stats.bestStreak) + "d", "Best Streak"), weightLp(1f, 0, 0, dp(8), 0));
        row2.addView(metricTile(stats.last7Days + "/7", "Last 7 Days"), weightLp(1f, 0, 0, 0, 0));
        statsCard.addView(row2, row2Lp);
        contentContainer.addView(statsCard, cardLp());

        // 2. Native Daily Reminder Card
        LinearLayout remCard = cardView("#121620", "#2A334A");
        remCard.addView(sectionTitle("DAILY ANDROID ALARM REMINDER", "#FACC15"));

        LinearLayout remRow = new LinearLayout(this);
        remRow.setOrientation(LinearLayout.HORIZONTAL);
        remRow.setGravity(Gravity.CENTER_VERTICAL);

        reminderStatusView = new TextView(this);
        reminderStatusView.setTextColor(Color.WHITE);
        reminderStatusView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        reminderStatusView.setTypeface(Typeface.DEFAULT_BOLD);
        remRow.addView(reminderStatusView, new LinearLayout.LayoutParams(
                0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        reminderSwitch = new Switch(this);
        reminderSwitch.setChecked(DailyReminderReceiver.isEnabled(this));
        reminderSwitch.setOnCheckedChangeListener((btn, checked) -> {
            DailyReminderReceiver.setReminder(
                    this, checked,
                    DailyReminderReceiver.getHour(this),
                    DailyReminderReceiver.getMinute(this));
            updateReminderLabel();
            Toast.makeText(this,
                    checked ? "Daily reminder scheduled (" + DailyReminderReceiver.getSummary(this) + ")"
                            : "Daily reminder turned off",
                    Toast.LENGTH_SHORT).show();
        });
        remRow.addView(reminderSwitch);
        remCard.addView(remRow);

        LinearLayout remActions = new LinearLayout(this);
        remActions.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams remActLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        remActLp.setMargins(0, dp(10), 0, 0);

        Button pickTimeBtn = pillButton("Pick Time", "#1A2030", "#FFFFFF");
        pickTimeBtn.setOnClickListener(v -> openTimePicker());
        remActions.addView(pickTimeBtn, weightLp(1f, 0, 0, dp(8), 0));

        Button testNotifBtn = pillButton("Test Notification", "#1A2030", "#22D3EE");
        testNotifBtn.setOnClickListener(v -> {
            DailyReminderReceiver.showReminderNotification(
                    this,
                    "AnatoFit 3D Reminder Ready",
                    "Daily training reminders are active on this device.");
            Toast.makeText(this, "Test reminder notification sent", Toast.LENGTH_SHORT).show();
        });
        remActions.addView(testNotifBtn, weightLp(1f, 0, 0, 0, 0));
        remCard.addView(remActions, remActLp);
        updateReminderLabel();
        contentContainer.addView(remCard, cardLp());

        // 3. Export CSV Card
        LinearLayout exportCard = cardView("#121620", "#2A334A");
        exportCard.addView(sectionTitle("OFFLINE DATA PORTABILITY", "#22C55E"));
        TextView expInfo = new TextView(this);
        expInfo.setText("All sessions stay strictly on-device in SQLite. Export or share your training log anytime.");
        expInfo.setTextColor(Color.parseColor("#C8D1E6"));
        expInfo.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        exportCard.addView(expInfo);

        Button exportCsvBtn = pillButton("Export Workout Log (CSV)", "#22C55E", "#090B10");
        LinearLayout.LayoutParams expBtnLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(48));
        expBtnLp.setMargins(0, dp(10), 0, 0);
        exportCsvBtn.setOnClickListener(v -> shareCsv());
        exportCard.addView(exportCsvBtn, expBtnLp);
        contentContainer.addView(exportCard, cardLp());

        // 4. Recent Sessions Journal
        LinearLayout histCard = cardView("#121620", "#2A334A");
        histCard.addView(sectionTitle("RECENT COMPLETED SESSIONS", "#FF8C1A"));

        List<WorkoutLogDatabase.Entry> entries = db.recent(30);
        if (entries.isEmpty()) {
            TextView empty = new TextView(this);
            empty.setText("No completed sessions recorded yet. Finish any 3D workout to populate your native history log.");
            empty.setTextColor(Color.parseColor("#8E9BB8"));
            empty.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
            histCard.addView(empty);
        } else {
            for (WorkoutLogDatabase.Entry e : entries) {
                LinearLayout row = new LinearLayout(this);
                row.setOrientation(LinearLayout.VERTICAL);
                row.setPadding(dp(10), dp(10), dp(10), dp(10));
                GradientDrawable bg = new GradientDrawable();
                bg.setColor(Color.parseColor("#1A2030"));
                bg.setCornerRadius(dp(12));
                row.setBackground(bg);

                TextView t = new TextView(this);
                t.setText(e.title);
                t.setTextColor(Color.WHITE);
                t.setTypeface(Typeface.DEFAULT_BOLD);
                t.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
                row.addView(t);

                TextView meta = new TextView(this);
                int mins = Math.max(1, (int) Math.round(e.durationSec / 60.0));
                meta.setText(String.format(Locale.US, "%s · %d min · %d exercises · +%d XP",
                        e.dayKey, mins, e.exercises, e.xp));
                meta.setTextColor(Color.parseColor("#C8D1E6"));
                meta.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
                row.addView(meta);

                LinearLayout.LayoutParams rlp = new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                rlp.setMargins(0, 0, 0, dp(8));
                histCard.addView(row, rlp);
            }
        }
        contentContainer.addView(histCard, cardLp());

        setContentView(root);
    }

    private void updateReminderLabel() {
        boolean on = DailyReminderReceiver.isEnabled(this);
        String timeStr = DailyReminderReceiver.formatTime(
                DailyReminderReceiver.getHour(this), DailyReminderReceiver.getMinute(this));
        reminderStatusView.setText(on ? "Scheduled daily at " + timeStr : "Disabled (" + timeStr + ")");
    }

    private void openTimePicker() {
        int h = DailyReminderReceiver.getHour(this);
        int m = DailyReminderReceiver.getMinute(this);
        new TimePickerDialog(this, (view, hourOfDay, minute) -> {
            DailyReminderReceiver.setReminder(this, true, hourOfDay, minute);
            reminderSwitch.setChecked(true);
            updateReminderLabel();
            Toast.makeText(this,
                    "Daily reminder set for " + DailyReminderReceiver.formatTime(hourOfDay, minute),
                    Toast.LENGTH_SHORT).show();
        }, h, m, true).show();
    }

    private void shareStatsSummary() {
        WorkoutLogDatabase.Stats s = WorkoutLogDatabase.get(this).stats();
        String msg = String.format(Locale.US,
                "AnatoFit 3D Progress: %d workouts completed, %d min trained, %d-day streak (best: %d days), %d XP! Zero-equipment 3D muscle guidance.",
                s.totalWorkouts, s.totalMinutes, s.currentStreak, s.bestStreak, s.totalXp);
        Intent send = new Intent(Intent.ACTION_SEND);
        send.setType("text/plain");
        send.putExtra(Intent.EXTRA_SUBJECT, "My AnatoFit 3D Workout Progress");
        send.putExtra(Intent.EXTRA_TEXT, msg);
        startActivity(Intent.createChooser(send, "Share Progress"));
    }

    private void shareCsv() {
        String csv = WorkoutLogDatabase.get(this).toCsv();
        Intent send = new Intent(Intent.ACTION_SEND);
        send.setType("text/csv");
        send.putExtra(Intent.EXTRA_SUBJECT, "AnatoFit 3D Workout Log (CSV)");
        send.putExtra(Intent.EXTRA_TEXT, csv);
        startActivity(Intent.createChooser(send, "Export Workout CSV"));
    }

    private TextView sectionTitle(String text, String colorHex) {
        TextView tv = new TextView(this);
        tv.setText(text);
        tv.setTextColor(Color.parseColor(colorHex));
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        tv.setTypeface(Typeface.DEFAULT_BOLD);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.setMargins(0, 0, 0, dp(10));
        tv.setLayoutParams(lp);
        return tv;
    }

    private LinearLayout cardView(String fillHex, String borderHex) {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(14), dp(14), dp(14), dp(14));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor(fillHex));
        bg.setStroke(dp(1), Color.parseColor(borderHex));
        bg.setCornerRadius(dp(16));
        card.setBackground(bg);
        return card;
    }

    private LinearLayout metricTile(String val, String label) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setPadding(dp(8), dp(10), dp(8), dp(10));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor("#1A2030"));
        bg.setCornerRadius(dp(12));
        box.setBackground(bg);

        TextView v = new TextView(this);
        v.setText(val);
        v.setTextColor(Color.WHITE);
        v.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20);
        v.setTypeface(Typeface.DEFAULT_BOLD);
        box.addView(v);

        TextView l = new TextView(this);
        l.setText(label);
        l.setTextColor(Color.parseColor("#8E9BB8"));
        l.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        box.addView(l);
        return box;
    }

    private Button pillButton(String label, String bgHex, String textHex) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextColor(Color.parseColor(textHex));
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setMinHeight(dp(44));
        b.setPadding(dp(14), dp(8), dp(14), dp(8));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor(bgHex));
        bg.setCornerRadius(dp(12));
        b.setBackground(bg);
        return b;
    }

    private LinearLayout.LayoutParams cardLp() {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.setMargins(0, 0, 0, dp(14));
        return lp;
    }

    private LinearLayout.LayoutParams weightLp(float w, int l, int t, int r, int b) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                0, ViewGroup.LayoutParams.WRAP_CONTENT, w);
        lp.setMargins(l, t, r, b);
        return lp;
    }

    private int dp(int v) {
        return Math.round(TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()));
    }
}
