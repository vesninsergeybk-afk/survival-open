package ru.vesninmed.survivor.delta;

import android.app.Activity;
import android.content.res.AssetManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;

public final class GameActivity extends Activity {
    private static final String DOMAIN="appassets.androidplatform.net";
    private static final String START="https://"+DOMAIN+"/index.html";
    private WebView game;
    private FrameLayout content;

    static boolean local(Uri u) {
        return "https".equals(u.getScheme()) && DOMAIN.equals(u.getAuthority());
    }

    private static final class LocalContent extends WebViewClient {
        private final AssetManager files;
        LocalContent(AssetManager files) { this.files=files; }

        @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest request) {
            return !local(request.getUrl());
        }
        private WebResourceResponse error() {
            return new WebResourceResponse("text/plain","utf-8",404,"Not Found",
                Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest request) {
            Uri u=request.getUrl();
            if(!local(u) || !"GET".equals(request.getMethod()))return error();
            String path=u.getPath();
            if(path==null || !path.startsWith("/"))return error();
            String name=path.length()==1?"index.html":path.substring(1);
            if(name.contains("..") || name.contains("\\") || name.startsWith("/"))return error();
            String type,charset="UTF-8";
            if(name.endsWith(".html")) type="text/html";
            else if(name.endsWith(".mjs") || name.endsWith(".js")) type="text/javascript";
            else if(name.endsWith(".css")) type="text/css";
            else if(name.endsWith(".txt")) type="text/plain";
            else {
                charset=null;
                if(name.endsWith(".webp")) type="image/webp";
                else if(name.endsWith(".mp3")) type="audio/mpeg";
                else if(name.endsWith(".woff")) type="font/woff";
                else return error();
            }
            try {
                InputStream stream=files.open(name,AssetManager.ACCESS_STREAMING);
                return new WebResourceResponse(type,charset,200,"OK",
                    Collections.singletonMap("Cache-Control","no-store"),stream);
            } catch(IOException missing) { return error(); }
        }
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        Window window=getWindow();
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        content=new FrameLayout(this);
        content.setBackgroundColor(Color.rgb(6,20,30));
        setContentView(content);
        if(Build.VERSION.SDK_INT>=28){
            content.setOnApplyWindowInsetsListener((view,insets)->{
                android.view.DisplayCutout notch=insets.getDisplayCutout();
                if(notch!=null) view.setPadding(notch.getSafeInsetLeft(),notch.getSafeInsetTop(),
                          notch.getSafeInsetRight(),notch.getSafeInsetBottom());
                else view.setPadding(0,0,0,0);
                return insets;
            });
            content.requestApplyInsets();
        }
        if(Build.VERSION.SDK_INT>=33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,this::back);
        }
        immersive();
        game=new WebView(this);
        game.setBackgroundColor(Color.rgb(6,20,30));
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        game.setHorizontalScrollBarEnabled(false);
        game.setVerticalScrollBarEnabled(false);
        game.setOnLongClickListener(view->true);
        WebSettings settings=game.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setSupportZoom(false);
        settings.setTextZoom(100);
        settings.setMediaPlaybackRequiresUserGesture(true);
        game.setWebViewClient(new LocalContent(getAssets()));
        content.addView(game,new FrameLayout.LayoutParams(-1,-1));
        game.loadUrl(START);
    }

    private void immersive() {
        Window w=getWindow();
        if(Build.VERSION.SDK_INT>=30) {
            WindowInsetsController c=w.getInsetsController();
            if(c!=null){
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        } else {
            w.getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_LAYOUT_STABLE|
                View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }
    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if(focus) immersive();
    }
    @Override public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        content.requestApplyInsets();
        immersive();
    }
    @Override public void onBackPressed(){ back(); }
    private void back(){
        if(game==null)return;
        game.evaluateJavascript("typeof window.gameBack==='function' && window.gameBack()",answer->{
            if(game==null || "true".equals(answer))return;
            if(game.getUrl()!=null && !START.equals(game.getUrl()))game.loadUrl(START);
            else moveTaskToBack(true);
        });
    }
    @Override protected void onPause(){
        if(game!=null){
            game.evaluateJavascript("if(window.gamePause) window.gamePause()",null);
            game.onPause();
        }
        super.onPause();
    }
    @Override protected void onResume(){
        super.onResume();
        if(game!=null)game.onResume();
        immersive();
    }
    @Override protected void onDestroy(){
        if(game!=null) {
            content.removeView(game);
            game.destroy();
            game=null;
        }
        super.onDestroy();
    }
}
