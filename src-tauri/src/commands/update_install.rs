use std::path::PathBuf;

#[tauri::command]
pub async fn download_update_asset(url: String, name: String) -> Result<String, String> {
    if url.trim().is_empty() || name.trim().is_empty() {
        return Err("missing url or name".to_string());
    }
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(180))
        .build()
        .map_err(|e| format!("http client error: {e}"))?;
    let resp = client
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("http error: {e}"))?;
    if !resp.status().is_success() {
        return Err(format!("http status {}", resp.status()));
    }
    let bytes = resp
        .bytes()
        .await
        .map_err(|e| format!("read body: {e}"))?;
    let safe_name = PathBuf::from(&name)
        .file_name()
        .and_then(|n| n.to_str())
        .map(|n| n.to_string())
        .unwrap_or_else(|| "melofy-update.exe".to_string());
    let dir = std::env::temp_dir();
    let path = dir.join(&safe_name);
    std::fs::write(&path, &bytes).map_err(|e| format!("write file: {e}"))?;
    Ok(path.to_string_lossy().into_owned())
}

#[tauri::command]
pub async fn install_update(path: String) -> Result<(), String> {
    let file = PathBuf::from(&path);
    if !file.exists() {
        return Err(format!("file not found: {}", file.display()));
    }
    let ext = file
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    if ext == "exe" {
        // NSIS silent install. `/R` makes the installer start MELOFY again once
        // the files are replaced (the installer stops the running app first).
        let mut cmd = tokio::process::Command::new(&file);
        cmd.arg("/S");
        cmd.arg("/R");
        let status = cmd
            .status()
            .await
            .map_err(|e| format!("start installer: {e}"))?;
        if !status.success() {
            return Err(format!("installer exited with {status}"));
        }
    } else if ext == "msi" {
        let mut cmd = tokio::process::Command::new("msiexec.exe");
        cmd.arg("/i").arg(&file).arg("/qn").arg("/norestart");
        let status = cmd
            .status()
            .await
            .map_err(|e| format!("start installer: {e}"))?;
        if !status.success() {
            return Err(format!("installer exited with {status}"));
        }
    } else {
        return Err(format!("unsupported installer type: .{ext}"));
    }
    Ok(())
}
