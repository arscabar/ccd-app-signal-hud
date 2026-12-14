fn main() {
    let manifest = tauri_build::AppManifest::new().commands(&[
        "set_hud_mode",
        "start_drag",
        "get_connect_config",
        "connect_url",
        "open_connect_setup",
    ]);
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(manifest))
        .expect("Could not build Signal HUD Desktop");
}
