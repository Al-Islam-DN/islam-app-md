package com.alislammd.imanfitnesss;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.ProgressBar;

import com.google.firebase.messaging.FirebaseMessaging;

import java.util.ArrayList;
import java.util.List;

/**
 * ImanFitness Android wrapper.
 *
 * The real app stays hosted on Lovable; this native shell loads it
 * full-screen in a WebView and provides the Android permissions the
 * web app needs. Permissions match Dawud's signed Play AAB (v1.0.7);
 * runtime requests happen only when the matching feature is used.
 * Native push is Firebase Cloud Messaging (same Firebase project as
 * the Lovable connector); the FCM token is stored locally and exposed
 * to the Lovable site only, for authenticated registration.
 */
public class MainActivity extends Activity {

    private static final String APP_URL = "https://islam-app-md.lovable.app";
    private static final int REQ_NOTIFICATIONS = 1001;
    private static final int REQ_LOCATION = 1002;
    private static final int REQ_FILE_CHOOSER = 1003;
    private static final int REQ_CAMERA_MIC = 1004;
    private static final int REQ_BACKGROUND_LOCATION = 1005;
    private static final String TAG = "ImanFitnessMain";
    private static final String APP_HOST = "islam-app-md.lovable.app";

    private WebView webView;
    private ProgressBar progressBar;
    private View errorLayout;

    // Pending WebView geolocation prompt, answered after the runtime
    // location permission decision.
    private String pendingGeoOrigin;
    private GeolocationPermissions.Callback pendingGeoCallback;

    // Pending <input type="file"> callback from the web app.
    private ValueCallback<Uri[]> filePathCallback;

    // Pending WebView camera/microphone request, answered after the
    // Android runtime permission decision.
    private PermissionRequest pendingMediaRequest;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        webView = findViewById(R.id.webview);
        progressBar = findViewById(R.id.progress);
        errorLayout = findViewById(R.id.error_layout);
        Button retryButton = findViewById(R.id.retry_button);
        retryButton.setOnClickListener(v -> {
            errorLayout.setVisibility(View.GONE);
            webView.setVisibility(View.VISIBLE);
            webView.reload();
        });

        configureWebView();
        ImanFirebaseMessagingService.ensureChannel(this);
        requestNotificationPermission();
        refreshFcmToken();

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(APP_URL);
        }
    }

    private void configureWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setGeolocationEnabled(true);
        // Athan audio should be able to start from the page's own controls.
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setSupportZoom(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setUserAgentString(
                settings.getUserAgentString() + " ImanFitnessAndroid/1.0.7");

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        cookieManager.setAcceptThirdPartyCookies(webView, true);

        // Host-checked bridge: only the Lovable site can read the FCM
        // token or trigger permission helpers (see AndroidBridge).
        webView.addJavascriptInterface(new AndroidBridge(), "ImanFitnessAndroid");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleUrl(request.getUrl());
            }

            @SuppressWarnings("deprecation")
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleUrl(Uri.parse(url));
            }

            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                progressBar.setVisibility(View.VISIBLE);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                progressBar.setVisibility(View.GONE);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request,
                                        WebResourceError error) {
                if (request.isForMainFrame()) {
                    showError();
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                progressBar.setProgress(newProgress);
                progressBar.setVisibility(newProgress >= 100 ? View.GONE : View.VISIBLE);
            }

            @Override
            public void onGeolocationPermissionsShowPrompt(
                    String origin, GeolocationPermissions.Callback callback) {
                if (hasLocationPermission()) {
                    callback.invoke(origin, true, false);
                } else {
                    // Ask Android first; answer the page after the decision
                    // in onRequestPermissionsResult.
                    pendingGeoOrigin = origin;
                    pendingGeoCallback = callback;
                    requestPermissions(new String[]{
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                    }, REQ_LOCATION);
                }
            }

            @Override
            public void onPermissionRequest(PermissionRequest request) {
                // Camera/microphone (declared to match the Play AAB):
                // grant the page only what Android has granted us;
                // ask the user first if needed.
                List<String> needed = new ArrayList<>();
                for (String resource : request.getResources()) {
                    if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)
                            && checkSelfPermission(Manifest.permission.CAMERA)
                            != PackageManager.PERMISSION_GRANTED) {
                        needed.add(Manifest.permission.CAMERA);
                    }
                    if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)
                            && checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                            != PackageManager.PERMISSION_GRANTED) {
                        needed.add(Manifest.permission.RECORD_AUDIO);
                    }
                }
                if (needed.isEmpty()) {
                    grantMediaRequest(request);
                } else {
                    if (pendingMediaRequest != null) {
                        pendingMediaRequest.deny();
                    }
                    pendingMediaRequest = request;
                    requestPermissions(
                            needed.toArray(new String[0]), REQ_CAMERA_MIC);
                }
            }

            @Override
            public boolean onShowFileChooser(WebView view,
                                             ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                Intent intent = params.createIntent();
                try {
                    startActivityForResult(intent, REQ_FILE_CHOOSER);
                } catch (ActivityNotFoundException e) {
                    filePathCallback = null;
                    return false;
                }
                return true;
            }
        });

        webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, length) -> {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
            } catch (ActivityNotFoundException ignored) {
                // No app can open the download; stay in ImanFitness.
            }
        });
    }

    /**
     * http/https stays inside the app (including sign-in redirects).
     * mailto:, tel:, sms:, market:, intent: and similar open the
     * matching Android app instead.
     */
    private boolean handleUrl(Uri uri) {
        String scheme = uri.getScheme();
        if (scheme == null || "http".equals(scheme) || "https".equals(scheme)
                || "about".equals(scheme) || "blob".equals(scheme)
                || "data".equals(scheme)) {
            return false;
        }
        try {
            Intent intent;
            if ("intent".equals(scheme)) {
                intent = Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME);
            } else {
                intent = new Intent(Intent.ACTION_VIEW, uri);
            }
            startActivity(intent);
        } catch (Exception ignored) {
            // Unknown scheme or no handler app: ignore the tap.
        }
        return true;
    }

    /** Grant only the camera/mic resources Android allows us. */
    private void grantMediaRequest(PermissionRequest request) {
        List<String> granted = new ArrayList<>();
        for (String resource : request.getResources()) {
            if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)
                    && checkSelfPermission(Manifest.permission.CAMERA)
                    == PackageManager.PERMISSION_GRANTED) {
                granted.add(resource);
            } else if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)
                    && checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                    == PackageManager.PERMISSION_GRANTED) {
                granted.add(resource);
            }
        }
        if (granted.isEmpty()) {
            request.deny();
        } else {
            request.grant(granted.toArray(new String[0]));
        }
    }

    /** Fetch + store the native FCM token (registration: see ANDROID.md). */
    private void refreshFcmToken() {
        FirebaseMessaging.getInstance().getToken()
                .addOnSuccessListener(token -> PushTokenStore.save(this, token))
                .addOnFailureListener(e ->
                        Log.w(TAG, "FCM token fetch failed; will retry on next launch."));
    }

    /**
     * Background location, policy-safe flow: only after fine location
     * is granted, with an explanation first. Never auto-requested on
     * first launch; the Lovable site triggers it via the JS bridge
     * when the user enables background Athan alerts.
     */
    void requestBackgroundLocationWithExplanation() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q
                || checkSelfPermission(Manifest.permission.ACCESS_BACKGROUND_LOCATION)
                == PackageManager.PERMISSION_GRANTED) {
            return;
        }
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                != PackageManager.PERMISSION_GRANTED) {
            // Foreground location must come first (geolocation prompt).
            requestPermissions(new String[]{
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION
            }, REQ_LOCATION);
            return;
        }
        new AlertDialog.Builder(this)
                .setTitle("Background location")
                .setMessage("ImanFitness uses your location in the background "
                        + "only to keep prayer times and Athan alerts accurate "
                        + "when you travel. You can change this anytime in "
                        + "Android Settings.")
                .setPositiveButton("Continue", (dialog, which) ->
                        requestPermissions(new String[]{
                                Manifest.permission.ACCESS_BACKGROUND_LOCATION
                        }, REQ_BACKGROUND_LOCATION))
                .setNegativeButton("Not now", null)
                .show();
    }

    /** Exact-alarm access is granted in system settings (Android 12+). */
    void requestExactAlarmAccess() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
            return;
        }
        AlarmManager alarms = (AlarmManager) getSystemService(ALARM_SERVICE);
        if (alarms != null && alarms.canScheduleExactAlarms()) {
            return;
        }
        try {
            Intent intent = new Intent(
                    Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                    Uri.parse("package:" + getPackageName()));
            startActivity(intent);
        } catch (ActivityNotFoundException ignored) {
            // Settings screen unavailable on this device.
        }
    }

    /** Ask to exempt Athan alerts from battery optimization. */
    void requestBatteryOptimizationExemption() {
        PowerManager power = (PowerManager) getSystemService(POWER_SERVICE);
        if (power == null || power.isIgnoringBatteryOptimizations(getPackageName())) {
            return;
        }
        try {
            Intent intent = new Intent(
                    Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                    Uri.parse("package:" + getPackageName()));
            startActivity(intent);
        } catch (ActivityNotFoundException ignored) {
            // Settings screen unavailable on this device.
        }
    }

    private boolean isAppHost() {
        String url = webView != null ? webView.getUrl() : null;
        if (url == null) {
            return false;
        }
        String host = Uri.parse(url).getHost();
        return APP_HOST.equals(host);
    }

    /**
     * Bridge for the Lovable web app. Every method is host-checked so
     * sign-in redirects or other pages in the WebView cannot read the
     * FCM token or trigger permission flows.
     */
    public class AndroidBridge {

        @JavascriptInterface
        public String getPlatform() {
            return "android";
        }

        /** Native FCM token, or "" until Firebase returns one. */
        @JavascriptInterface
        public String getFcmToken() {
            if (!isAppHost()) {
                return "";
            }
            String token = PushTokenStore.get(MainActivity.this);
            return token != null ? token : "";
        }

        @JavascriptInterface
        public void requestBackgroundLocation() {
            if (isAppHost()) {
                runOnUiThread(MainActivity.this::requestBackgroundLocationWithExplanation);
            }
        }

        @JavascriptInterface
        public void requestExactAlarm() {
            if (isAppHost()) {
                runOnUiThread(MainActivity.this::requestExactAlarmAccess);
            }
        }

        @JavascriptInterface
        public void requestBatteryOptimization() {
            if (isAppHost()) {
                runOnUiThread(MainActivity.this::requestBatteryOptimizationExemption);
            }
        }
    }

    private void showError() {
        progressBar.setVisibility(View.GONE);
        webView.setVisibility(View.GONE);
        errorLayout.setVisibility(View.VISIBLE);
    }

    private boolean hasLocationPermission() {
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
                == PackageManager.PERMISSION_GRANTED;
    }

    private void requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(
                    new String[]{Manifest.permission.POST_NOTIFICATIONS},
                    REQ_NOTIFICATIONS);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions,
                                           int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_LOCATION && pendingGeoCallback != null) {
            // Only grant the page geolocation if Android granted us location.
            pendingGeoCallback.invoke(pendingGeoOrigin, hasLocationPermission(), false);
            pendingGeoOrigin = null;
            pendingGeoCallback = null;
        }
        if (requestCode == REQ_CAMERA_MIC && pendingMediaRequest != null) {
            grantMediaRequest(pendingMediaRequest);
            pendingMediaRequest = null;
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILE_CHOOSER && filePathCallback != null) {
            Uri[] results = null;
            if (resultCode == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    int count = data.getClipData().getItemCount();
                    results = new Uri[count];
                    for (int i = 0; i < count; i++) {
                        results[i] = data.getClipData().getItemAt(i).getUri();
                    }
                } else if (data.getData() != null) {
                    results = new Uri[]{data.getData()};
                }
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (errorLayout.getVisibility() == View.VISIBLE) {
            errorLayout.setVisibility(View.GONE);
            webView.setVisibility(View.VISIBLE);
            webView.reload();
        } else if (webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        webView.saveState(outState);
    }

    @Override
    protected void onPause() {
        webView.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        webView.onResume();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }
}
