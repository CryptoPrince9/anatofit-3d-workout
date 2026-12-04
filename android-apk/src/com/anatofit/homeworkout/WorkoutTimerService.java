package com.anatofit.homeworkout;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;

import java.util.Locale;

/**
 * Native Foreground Service keeping active voice-guided workouts visible in the
 * Android notification shade with live countdown timer and Pause/Stop controls.
 */
public final class WorkoutTimerService extends Service {

    public static final String CHANNEL_ID = "anatofit_active_workout";
    public static final int NOTIFICATION_ID = 4101;

    public static final String ACTION_START = "com.anatofit.homeworkout.WORKOUT_START";
    public static final String ACTION_UPDATE = "com.anatofit.homeworkout.WORKOUT_UPDATE";
    public static final String ACTION_STOP = "com.anatofit.homeworkout.WORKOUT_STOP";
    public static final String ACTION_TOGGLE_PAUSE = "com.anatofit.homeworkout.WORKOUT_TOGGLE_PAUSE";
    public static final String BROADCAST_CONTROL = "com.anatofit.homeworkout.BROADCAST_WORKOUT_CONTROL";

    public static final String EXTRA_EXERCISE = "exercise";
    public static final String EXTRA_SECONDS = "seconds";
    public static final String EXTRA_PAUSED = "paused";
    public static final String EXTRA_STEP = "step";
    public static final String EXTRA_COMMAND = "command";

    private boolean foregroundStarted = false;

    @Override
    public void onCreate() {
        super.onCreate();
        ensureChannel();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            stopSelfSafely();
            return START_NOT_STICKY;
        }
        String action = intent.getAction();
        if (ACTION_STOP.equals(action)) {
            sendControlBroadcast("stop");
            stopSelfSafely();
            return START_NOT_STICKY;
        }
        if (ACTION_TOGGLE_PAUSE.equals(action)) {
            sendControlBroadcast("toggle_pause");
            return START_NOT_STICKY;
        }

        String exercise = intent.getStringExtra(EXTRA_EXERCISE);
        if (exercise == null || exercise.trim().isEmpty()) {
            exercise = "AnatoFit 3D Session";
        }
        int seconds = Math.max(0, intent.getIntExtra(EXTRA_SECONDS, 0));
        boolean paused = intent.getBooleanExtra(EXTRA_PAUSED, false);
        String step = intent.getStringExtra(EXTRA_STEP);
        if (step == null) step = "";

        Notification notif = buildNotification(exercise, seconds, paused, step);
        if (!foregroundStarted) {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    startForeground(NOTIFICATION_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
                } else {
                    startForeground(NOTIFICATION_ID, notif);
                }
                foregroundStarted = true;
            } catch (Throwable ignored) {
                NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) {
                    try { nm.notify(NOTIFICATION_ID, notif); } catch (SecurityException ignored2) {}
                }
            }
        } else {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                try { nm.notify(NOTIFICATION_ID, notif); } catch (SecurityException ignored) {}
            }
        }
        return START_NOT_STICKY;
    }

    private void sendControlBroadcast(String cmd) {
        Intent b = new Intent(BROADCAST_CONTROL);
        b.setPackage(getPackageName());
        b.putExtra(EXTRA_COMMAND, cmd);
        sendBroadcast(b);
    }

    private void stopSelfSafely() {
        if (foregroundStarted) {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                    stopForeground(STOP_FOREGROUND_REMOVE);
                } else {
                    @SuppressWarnings("deprecation")
                    boolean unused = true;
                    stopForeground(true);
                }
            } catch (Throwable ignored) {}
            foregroundStarted = false;
        }
        stopSelf();
    }

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID,
                    "Active Workout Timer",
                    NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("Live countdown and voice coaching status during active workouts.");
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
    }

    private Notification buildNotification(String exercise, int seconds, boolean paused, String step) {
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT
                | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPi = PendingIntent.getActivity(this, 10, openIntent, piFlags);

        Intent pauseIntent = new Intent(this, WorkoutTimerService.class);
        pauseIntent.setAction(ACTION_TOGGLE_PAUSE);
        PendingIntent pausePi = PendingIntent.getService(this, 11, pauseIntent, piFlags);

        Intent stopIntent = new Intent(this, WorkoutTimerService.class);
        stopIntent.setAction(ACTION_STOP);
        PendingIntent stopPi = PendingIntent.getService(this, 12, stopIntent, piFlags);

        String timerStr = String.format(Locale.US, "%02d:%02d", seconds / 60, seconds % 60);
        String statusText = (paused ? "PAUSED · " : "") + timerStr + (step.isEmpty() ? "" : " · " + step);

        Notification.Builder b = (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
                ? new Notification.Builder(this, CHANNEL_ID)
                : new Notification.Builder(this);
        b.setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(exercise)
                .setContentText(statusText)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setContentIntent(openPi)
                .addAction(0, paused ? "Resume" : "Pause", pausePi)
                .addAction(0, "Stop", stopPi);

        return b.build();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
