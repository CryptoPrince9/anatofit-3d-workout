package com.anatofit.homeworkout;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.TimePickerDialog;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.speech.tts.TextToSpeech;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.Toast;

import java.util.Locale;

/**
 * Native Android shell for AnatoFit 3D integrating:
 * - Native bottom toolbar (Workout, SQLite History & Stats, Daily Alarm Reminder, Share)
 * - Foreground WorkoutTimerService live notification & Pause/Stop media control bridge
 * - Local SQLite WorkoutLogDatabase journal
 * - Native TextToSpeech voice coaching + ToneGenerator countdown chimes + haptic feedback
 */
public class MainActivity extends Activity {
    private static final String PREFS_NAME = "anatofit_native_prefs";
    private static final String KEY_STATE = "user_profile_state_v1";
    private static final int REQ_POST_NOTIFICATIONS = 2001;

    private WebView webView;
    private TextToSpeech tts;
    private ToneGenerator toneGen;
    private boolean ttsReady = false;
    private Button reminderTabBtn;
    private boolean controlReceiverRegistered = false;

    private final BroadcastReceiver workoutControlReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (intent == null || webView == null) return;
            String cmd = intent.getStringExtra(WorkoutTimerService.EXTRA_COMMAND);
            if (cmd == null) return;
            final String safeCmd = cmd.replaceAll("[^a-z_]", "");
            runOnUiThread(() -> {
                if (webView != null) {
                    webView.evaluateJavascript(
                            "(function(){ if(window.__onNativeWorkoutControl) window.__onNativeWorkoutControl('"
                                    + safeCmd + "'); })()",
                            null);
                }
            });
        }
    };

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        if (window != null) {
            window.setStatusBarColor(Color.parseColor("#090B10"));
            window.setNavigationBarColor(Color.parseColor("#121620"));
        }

        DailyReminderReceiver.ensureChannel(this);
        maybeRequestNotificationsPermission();

        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                int res = tts.setLanguage(Locale.US);
                ttsReady = (res != TextToSpeech.LANG_MISSING_DATA && res != TextToSpeech.LANG_NOT_SUPPORTED);
                if (ttsReady) {
                    tts.setSpeechRate(0.98f);
                }
            }
        });

        try {
            toneGen = new ToneGenerator(AudioManager.STREAM_MUSIC, 80);
        } catch (Throwable ignored) {
            toneGen = null;
        }

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.parseColor("#090B10"));
        root.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#090B10"));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setTextZoom(100);

        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient());
        webView.addJavascriptInterface(new NativeBridge(), "AnatoFitNative");

        root.addView(webView, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        root.addView(buildNativeBottomBar());

        setContentView(root);
        registerControlReceiver();
        webView.loadUrl("file:///android_asset/www/index.html");
    }

    @Override
    protected void onResume() {
        super.onResume();
        refreshReminderButtonLabel();
    }

    private LinearLayout buildNativeBottomBar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(Color.parseColor("#121620"));
        bar.setPadding(dp(8), dp(6), dp(8), dp(6));

        Button workoutBtn = navButton("3D Coach", "#FF2A3C", "#FFFFFF");
        workoutBtn.setOnClickListener(v -> {
            if (webView != null) {
                webView.evaluateJavascript("(function(){ if(typeof renderHome==='function') renderHome(); })()", null);
            }
        });

        Button historyBtn = navButton("History & Log", "#1A2030", "#FFFFFF");
        historyBtn.setOnClickListener(v -> openHistoryActivity());

        reminderTabBtn = navButton("Alarm: OFF", "#1A2030", "#FACC15");
        reminderTabBtn.setOnClickListener(v -> openNativeReminderPicker());

        Button shareBtn = navButton("Share", "#1A2030", "#22D3EE");
        shareBtn.setOnClickListener(v -> shareCurrentStats());

        bar.addView(workoutBtn, navLp(0, dp(4)));
        bar.addView(historyBtn, navLp(dp(4), dp(4)));
        bar.addView(reminderTabBtn, navLp(dp(4), dp(4)));
        bar.addView(shareBtn, navLp(dp(4), 0));
        refreshReminderButtonLabel();
        return bar;
    }

    private void refreshReminderButtonLabel() {
        if (reminderTabBtn == null) return;
        String summary = DailyReminderReceiver.getSummary(this);
        reminderTabBtn.setText("OFF".equals(summary)
                ? "Alarm: OFF"
                : DailyReminderReceiver.formatTime(
                        DailyReminderReceiver.getHour(this),
                        DailyReminderReceiver.getMinute(this)));
    }

    private void maybeRequestNotificationsPermission() {
        if (Build.VERSION.SDK_INT >= 33) {
            if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_POST_NOTIFICATIONS);
            }
        }
    }

    private void registerControlReceiver() {
        if (controlReceiverRegistered) return;
        IntentFilter f = new IntentFilter(WorkoutTimerService.BROADCAST_CONTROL);
        if (Build.VERSION.SDK_INT >= 33) {
            registerReceiver(workoutControlReceiver, f, Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(workoutControlReceiver, f);
        }
        controlReceiverRegistered = true;
    }

    private void openHistoryActivity() {
        startActivity(new Intent(this, HistoryActivity.class));
    }

    private void openNativeReminderPicker() {
        int h = DailyReminderReceiver.getHour(this);
        int m = DailyReminderReceiver.getMinute(this);
        new TimePickerDialog(this, (view, hourOfDay, minute) -> {
            DailyReminderReceiver.setReminder(this, true, hourOfDay, minute);
            refreshReminderButtonLabel();
            Toast.makeText(this,
                    "Daily workout alarm set for " + DailyReminderReceiver.formatTime(hourOfDay, minute),
                    Toast.LENGTH_SHORT).show();
        }, h, m, true).show();
    }

    private void shareCurrentStats() {
        WorkoutLogDatabase.Stats s = WorkoutLogDatabase.get(this).stats();
        String msg = String.format(Locale.US,
                "Training with AnatoFit 3D! %d sessions completed (%d min), %d-day streak, %d XP.",
                s.totalWorkouts, s.totalMinutes, s.currentStreak, s.totalXp);
        shareTextInternal(msg);
    }

    private void shareTextInternal(String text) {
        Intent send = new Intent(Intent.ACTION_SEND);
        send.setType("text/plain");
        send.putExtra(Intent.EXTRA_SUBJECT, "AnatoFit 3D Workout Progress");
        send.putExtra(Intent.EXTRA_TEXT, text);
        startActivity(Intent.createChooser(send, "Share Workout"));
    }

    private void dispatchWorkoutService(String action, String exercise, int seconds, boolean paused, String step) {
        try {
            Intent svc = new Intent(this, WorkoutTimerService.class);
            svc.setAction(action);
            if (exercise != null) svc.putExtra(WorkoutTimerService.EXTRA_EXERCISE, exercise);
            svc.putExtra(WorkoutTimerService.EXTRA_SECONDS, seconds);
            svc.putExtra(WorkoutTimerService.EXTRA_PAUSED, paused);
            if (step != null) svc.putExtra(WorkoutTimerService.EXTRA_STEP, step);

            if (WorkoutTimerService.ACTION_STOP.equals(action)) {
                stopService(svc);
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                    && WorkoutTimerService.ACTION_START.equals(action)) {
                startForegroundService(svc);
            } else {
                startService(svc);
            }
        } catch (Throwable ignored) {
            // Safe fallback if background restrictions block FGS start
        }
    }

    public class NativeBridge {
        @JavascriptInterface
        public boolean isNativeAndroid() {
            return true;
        }

        @JavascriptInterface
        public int getNativeVersionCode() {
            return 2;
        }

        @JavascriptInterface
        public void setKeepScreenOn(final boolean keepOn) {
            runOnUiThread(() -> {
                if (getWindow() == null) return;
                if (keepOn) {
                    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                } else {
                    getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }

        @JavascriptInterface
        public void vibrate(int ms) {
            try {
                Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                if (v == null || !v.hasVibrator()) return;
                int clamped = Math.max(15, Math.min(400, ms));
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    v.vibrate(VibrationEffect.createOneShot(clamped, VibrationEffect.DEFAULT_AMPLITUDE));
                } else {
                    @SuppressWarnings("deprecation")
                    int legacyMs = clamped;
                    v.vibrate(legacyMs);
                }
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public void playBeep(boolean phaseDone) {
            try {
                if (toneGen != null) {
                    toneGen.startTone(
                            phaseDone ? ToneGenerator.TONE_PROP_ACK : ToneGenerator.TONE_PROP_BEEP,
                            phaseDone ? 220 : 90);
                }
            } catch (Throwable ignored) {
            }
        }

        @JavascriptInterface
        public void speak(String text) {
            if (tts != null && ttsReady && text != null && !text.isEmpty()) {
                tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "anatofit_cue");
            }
        }

        @JavascriptInterface
        public void saveState(String json) {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().putString(KEY_STATE, json).apply();
        }

        @JavascriptInterface
        public String loadState() {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            return prefs.getString(KEY_STATE, "");
        }

        @JavascriptInterface
        public void logWorkout(String title, int durationSec, int exercises, int xp) {
            try {
                WorkoutLogDatabase.get(MainActivity.this).logWorkout(title, durationSec, exercises, xp);
            } catch (Throwable ignored) {
            }
        }

        @JavascriptInterface
        public String getHistoryJson(int limit) {
            try {
                return WorkoutLogDatabase.get(MainActivity.this).historyJson(limit);
            } catch (Throwable ignored) {
                return "[]";
            }
        }

        @JavascriptInterface
        public void startWorkoutService(String exercise, int seconds, boolean paused, String step) {
            dispatchWorkoutService(WorkoutTimerService.ACTION_START, exercise, seconds, paused, step);
        }

        @JavascriptInterface
        public void updateWorkoutService(String exercise, int seconds, boolean paused, String step) {
            dispatchWorkoutService(WorkoutTimerService.ACTION_UPDATE, exercise, seconds, paused, step);
        }

        @JavascriptInterface
        public void stopWorkoutService() {
            dispatchWorkoutService(WorkoutTimerService.ACTION_STOP, null, 0, false, null);
        }

        @JavascriptInterface
        public void openHistoryScreen() {
            runOnUiThread(MainActivity.this::openHistoryActivity);
        }

        @JavascriptInterface
        public void openReminderPicker() {
            runOnUiThread(MainActivity.this::openNativeReminderPicker);
        }

        @JavascriptInterface
        public String getReminderSummary() {
            return DailyReminderReceiver.getSummary(MainActivity.this);
        }

        @JavascriptInterface
        public void shareProgress(String customText) {
            runOnUiThread(() -> {
                if (customText != null && !customText.trim().isEmpty()) {
                    shareTextInternal(customText.trim());
                } else {
                    shareCurrentStats();
                }
            });
        }
    }

    private Button navButton(String label, String bgHex, String textHex) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextColor(Color.parseColor(textHex));
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setMinHeight(dp(42));
        b.setPadding(dp(6), dp(6), dp(6), dp(6));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor(bgHex));
        bg.setCornerRadius(dp(10));
        b.setBackground(bg);
        return b;
    }

    private LinearLayout.LayoutParams navLp(int left, int right) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                0, dp(42), 1f);
        lp.setMargins(left, 0, right, 0);
        return lp;
    }

    private int dp(int v) {
        return Math.round(TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()));
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (webView != null) {
            webView.evaluateJavascript(
                    "(function(){ return window.__handleAndroidBack ? window.__handleAndroidBack() : false; })()",
                    result -> {
                        if (!"true".equals(result)) {
                            MainActivity.super.onBackPressed();
                        }
                    });
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        dispatchWorkoutService(WorkoutTimerService.ACTION_STOP, null, 0, false, null);
        if (controlReceiverRegistered) {
            try {
                unregisterReceiver(workoutControlReceiver);
            } catch (Throwable ignored) {}
            controlReceiverRegistered = false;
        }
        if (toneGen != null) {
            try { toneGen.release(); } catch (Throwable ignored) {}
            toneGen = null;
        }
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }
}
