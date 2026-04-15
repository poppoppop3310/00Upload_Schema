## 🚀 自動部署 (GitHub Pages)

本專案已配置 GitHub Actions 自動部屬。當程式碼推送到 `main` 分支時，會自動觸發建置與部屬流程。

### 部署步驟
1. 進入 GitHub Repository 的 **Settings > Pages**。
2. 在 **Build and deployment > Source** 選擇 `GitHub Actions`。
3. 程式碼推送到 `main` 後，即可在 Action 標籤頁查看進度。

### 🔐 環境變數設定
若需自定義環境變數（參考 `.env.example`），請至 GitHub Repository 的 **Settings > Secrets and variables > Actions** 設定：

| 變數名稱 | 類型 | 說明 |
| :--- | :--- | :--- |
| `VITE_APP_TITLE` | Variable | 應用程式標題 |
| `VITE_ENABLE_ANALYTICS` | Variable | 是否開啟分析功能 (`true`/`false`) |
| `VITE_API_URL` | Secret | API 介接網址（建議設為 Secret） |

## 🛠️ 開發與建置

```bash
# 安裝依賴
npm install

# 本地開發
npm run dev

# 專案建置
npm run build
```

