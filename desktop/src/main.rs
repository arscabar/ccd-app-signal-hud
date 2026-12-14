#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{fs, path::PathBuf};
use tauri::{LogicalPosition, LogicalSize, Manager, Url, WebviewUrl, WebviewWindowBuilder};

fn config_path(app: &tauri::AppHandle) -> Option<PathBuf> {
    app.path().app_config_dir().ok().map(|d| d.join("connect.json"))
}

fn read_saved_url(app: &tauri::AppHandle) -> Option<String> {
    let p = config_path(app)?;
    let raw = fs::read_to_string(p).ok()?;
    let val: serde_json::Value = serde_json::from_str(&raw).ok()?;
    val.get("url")?.as_str().map(|s| s.trim().to_string()).filter(|s| !s.is_empty())
}

fn save_url(app: &tauri::AppHandle, url: &str) -> Result<(), String> {
    let p = config_path(app).ok_or("설정 경로를 찾을 수 없습니다.")?;
    if let Some(parent) = p.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let body = serde_json::json!({ "url": url });
    fs::write(p, serde_json::to_string_pretty(&body).map_err(|e| e.to_string())?)
        .map_err(|e| e.to_string())
}

fn normalize_target(raw: &str) -> Result<Url, String> {
    let trimmed = raw.trim();
    let parsed: Url = trimmed.parse().map_err(|_| "올바른 URL 형식이 아닙니다.".to_string())?;
    if parsed.scheme() != "http" && parsed.scheme() != "https" {
        return Err("http 또는 https 주소만 사용할 수 있습니다.".to_string());
    }
    Ok(parsed)
}

#[tauri::command]
fn set_hud_mode(window: tauri::WebviewWindow, mode: String) -> Result<(), String> {
    if mode == "orb" {
        window
            .set_size(LogicalSize::new(96.0, 96.0))
            .map_err(|e| e.to_string())?;
        if let Ok(Some(mon)) = window.current_monitor() {
            let scale = mon.scale_factor();
            let sw = mon.size().width as f64 / scale;
            let sh = mon.size().height as f64 / scale;
            let mx = mon.position().x as f64 / scale;
            let my = mon.position().y as f64 / scale;
            let _ = window.set_position(LogicalPosition::new(mx + sw - 120.0, my + sh - 136.0));
        }
    } else if mode == "mini" {
        let (mut w, mut h) = (408.0_f64, 368.0_f64);
        if let Ok(Some(mon)) = window.current_monitor() {
            let scale = mon.scale_factor();
            let sw = mon.size().width as f64 / scale;
            let sh = mon.size().height as f64 / scale;
            let mx = mon.position().x as f64 / scale;
            let my = mon.position().y as f64 / scale;
            w = w.min(sw - 32.0);
            h = h.min(sh - 64.0);
            window
                .set_size(LogicalSize::new(w, h))
                .map_err(|e| e.to_string())?;
            let _ = window.set_position(LogicalPosition::new(mx + sw - w - 24.0, my + sh - h - 56.0));
        } else {
            window
                .set_size(LogicalSize::new(w, h))
                .map_err(|e| e.to_string())?;
        }
    } else {
        let (mut w, mut h) = (980.0_f64, 720.0_f64);
        if let Ok(Some(mon)) = window.current_monitor() {
            let scale = mon.scale_factor();
            w = w.min((mon.size().width as f64 / scale) * 0.92);
            h = h.min((mon.size().height as f64 / scale) * 0.88);
        }
        window
            .set_size(LogicalSize::new(w, h))
            .map_err(|e| e.to_string())?;
        let _ = window.center();
    }
    Ok(())
}

#[tauri::command]
fn start_drag(window: tauri::WebviewWindow) -> Result<(), String> {
    window.start_dragging().map_err(|e| e.to_string())
}

#[tauri::command]
fn get_connect_config(app: tauri::AppHandle) -> serde_json::Value {
    let port = std::env::var("SIGNAL_PORT")
        .ok()
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| "4799".to_string());
    let local_url = format!("http://127.0.0.1:{}/home.html?orb=1", port.trim());
    let saved = read_saved_url(&app).unwrap_or_default();
    serde_json::json!({ "localUrl": local_url, "savedUrl": saved })
}

#[tauri::command]
fn connect_url(app: tauri::AppHandle, window: tauri::WebviewWindow, url: String) -> Result<(), String> {
    let parsed = normalize_target(&url)?;
    save_url(&app, parsed.as_str())?;
    let _ = set_hud_mode(window.clone(), "orb".to_string());
    window.navigate(parsed).map_err(|e| e.to_string())
}

#[tauri::command]
fn open_connect_setup(window: tauri::WebviewWindow) -> Result<(), String> {
    window
        .set_size(LogicalSize::new(460.0, 380.0))
        .map_err(|e| e.to_string())?;
    let _ = window.center();
    let setup_url: Url = "http://tauri.localhost/index.html"
        .parse()
        .map_err(|e| format!("{e}"))?;
    window.navigate(setup_url).map_err(|e| e.to_string())
}

fn main() {
    let env_url = std::env::var("SIGNAL_URL").ok().filter(|s| !s.trim().is_empty());

    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            set_hud_mode,
            start_drag,
            get_connect_config,
            connect_url,
            open_connect_setup
        ])
        .setup(move |app| {
            let initial = env_url
                .as_deref()
                .and_then(|s| normalize_target(s).ok())
                .or_else(|| read_saved_url(app.handle()).and_then(|s| normalize_target(&s).ok()));

            let start_orb = initial.is_some();
            let web_url = match initial {
                Some(u) => WebviewUrl::External(u),
                None => WebviewUrl::App("index.html".into()),
            };

            let (w, h) = if start_orb { (96.0, 96.0) } else { (460.0, 380.0) };
            let win = WebviewWindowBuilder::new(app, "main", web_url)
                .title("Signal HUD")
                .transparent(true)
                .decorations(false)
                .always_on_top(true)
                .shadow(false)
                .inner_size(w, h)
                .build()?;

            if start_orb {
                if let Ok(Some(mon)) = win.primary_monitor() {
                    let scale = mon.scale_factor();
                    let sw = mon.size().width as f64 / scale;
                    let sh = mon.size().height as f64 / scale;
                    let _ = win.set_position(LogicalPosition::new(sw - 120.0, sh - 136.0));
                }
            } else {
                let _ = win.center();
            }
            if let Some(main) = app.get_webview_window("main") {
                let _ = main.show();
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Signal HUD Desktop");
}
