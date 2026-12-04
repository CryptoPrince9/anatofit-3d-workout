package com.anatofit.homeworkout;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import java.util.Calendar;
import java.util.Locale;

/**
 * Native daily workout reminder receiver and AlarmManager scheduler.
 */
public final class DailyReminderReceiver extends BroadcastReceiver {

    public static final String CHANNEL_ID = "anatofit_daily_reminder";
    public static final int NOTIFICATION_ID = 4102;
    private static final int REQUEST_CODE = 4102;

    private static final String PREFS = "anatofit_reminder_prefs";
    private static final String KEY_ENABLED = "reminder_enabled";
    private static final String KEY_HOUR = "reminder_hour";
    private static final String KEY_MINUTE = "reminder_minute";

    public static final String ACTION_DAILY_REMINDER = "com.anatofit.homeworkout.ACTION_DAILY_REMINDER";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null) return;
        if (!isEnabled(context)) return;

        showReminderNotification(context,
                "Time for Your AnatoFit 3D Session",
                "Keep your streak alive with a 10-minute zero-equipment workout.");

        // Schedule next day's reminder cleanly (setAndAllowWhileIdle is one-shot)
        scheduleNext(context, getHour(context), getMinute(context));
    }

    public static void ensureChannel(Context ctx) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID,
                    "Daily Workout Reminders",
                    NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription("Scheduled daily reminders to keep your AnatoFit 3D streak active.");
            nm.createNotificationChannel(ch);
        }
    }

    public static void showReminderNotification(Context ctx, String title, String body) {
        ensureChannel(ctx);
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        Intent launch = new Intent(ctx, MainActivity.class);
        launch.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT
                | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent contentPi = PendingIntent.getActivity(ctx, REQUEST_CODE + 1, launch, piFlags);

        Notification.Builder b = (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
                ? new Notification.Builder(ctx, CHANNEL_ID)
                : new Notification.Builder(ctx);
        b.setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(title)
                .setContentText(body)
                .setAutoCancel(true)
                .setContentIntent(contentPi);

        try {
            nm.notify(NOTIFICATION_ID, b.build());
        } catch (SecurityException ignored) {
            // POST_NOTIFICATIONS not granted yet on Android 13+
        }
    }

    public static boolean isEnabled(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(KEY_ENABLED, false);
    }

    public static int getHour(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt(KEY_HOUR, 18);
    }

    public static int getMinute(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt(KEY_MINUTE, 0);
    }

    public static String formatTime(int hour, int minute) {
        int h = Math.max(0, Math.min(23, hour));
        int m = Math.max(0, Math.min(59, minute));
        return String.format(Locale.US, "%02d:%02d", h, m);
    }

    public static String getSummary(Context ctx) {
        if (!isEnabled(ctx)) return "OFF";
        return "Daily " + formatTime(getHour(ctx), getMinute(ctx));
    }

    public static void setReminder(Context ctx, boolean enabled, int hour, int minute) {
        int h = Math.max(0, Math.min(23, hour));
        int m = Math.max(0, Math.min(59, minute));
        SharedPreferences.Editor ed = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
        ed.putBoolean(KEY_ENABLED, enabled);
        ed.putInt(KEY_HOUR, h);
        ed.putInt(KEY_MINUTE, m);
        ed.apply();

        if (enabled) {
            scheduleNext(ctx, h, m);
        } else {
            cancel(ctx);
        }
    }

    static long computeNextTriggerMillis(Calendar now, int hour, int minute) {
        Calendar target = (Calendar) now.clone();
        target.set(Calendar.HOUR_OF_DAY, Math.max(0, Math.min(23, hour)));
        target.set(Calendar.MINUTE, Math.max(0, Math.min(59, minute)));
        target.set(Calendar.SECOND, 0);
        target.set(Calendar.MILLISECOND, 0);
        if (target.getTimeInMillis() <= now.getTimeInMillis()) {
            target.add(Calendar.DAY_OF_YEAR, 1);
        }
        return target.getTimeInMillis();
    }

    public static void scheduleNext(Context ctx, int hour, int minute) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = reminderPendingIntent(ctx);
        long triggerAt = computeNextTriggerMillis(Calendar.getInstance(), hour, minute);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
        } else {
            am.set(AlarmManager.RTC_WAKEUP, triggerAt, pi);
        }
    }

    public static void cancel(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        am.cancel(reminderPendingIntent(ctx));
    }

    private static PendingIntent reminderPendingIntent(Context ctx) {
        Intent i = new Intent(ctx, DailyReminderReceiver.class);
        i.setAction(ACTION_DAILY_REMINDER);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT
                | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getBroadcast(ctx, REQUEST_CODE, i, flags);
    }
}
