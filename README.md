# 島嶼漫遊 (Island Roaming) - 後端專案

這是「島嶼漫遊」打工換宿平台的後端服務。它為前端應用程式提供了所有必要的 API 和業務邏輯，包括使用者身份驗證、資料庫管理、檔案上傳等。

本專案使用 Node.js 和 Express 框架搭建，並透過 Mongoose 與 MongoDB 資料庫進行互動，為背包客 (Seeker) 與旅宿主人 (Host) 之間的媒合提供穩定可靠的支援。

## ✨ 核心功能

- **使用者身份驗證**:

  - 提供基於角色的註冊與登入系統 (背包客/旅宿主人)。
  - 使用 `passport.js` 搭配 `passport-local` 進行帳號密碼驗證。
  - 透過 `passport-jwt` 簽發與驗證 JSON Web Tokens (JWT)，保護受限路由。
  - 使用 `bcrypt` 對使用者密碼進行安全的雜湊處理。

- **職缺管理 (Jobs)**:

  - 旅宿主人可以建立、讀取、更新和刪除 (CRUD) 換宿職缺。
  - 職缺資料包含詳細地點、工作內容、福利、需求人數、照片等。
  - 提供公開的 API 讓所有使用者瀏覽職缺列表與詳情。

- **履歷管理 (Resumes)**:

  - 背包客可以建立和管理個人履歷。
  - 履歷包含學經歷、技能、換宿偏好、個人照片等。
  - 提供 API 讓旅宿主人可以瀏覽公開的背包客履歷。

- **互動系統 (Applications & Invitations)**:

  - **應徵 (Application)**：背包客可以對職缺發送應徵申請，旅宿主人可以管理並回覆這些申請 (接受/拒絕)。
  - **邀請 (Invitation)**：旅宿主人可以主動向背包客發送換宿邀請，背包客可以回覆邀請 (接受/拒絕)。

- **圖片上傳**:

  - 使用 `multer` 處理圖片上傳請求。
  - 整合 `multer-storage-cloudinary` 將職缺與履歷的圖片安全地儲存至 Cloudinary 雲端服務。
  - 包含檔案類型與大小的驗證機制。

- **資料驗證**:
  - 使用 `express-validator` 在 API 路由層對傳入的請求資料進行嚴格的驗證與清理，確保資料完整性。

## 🛠️ 技術棧

- **執行環境**: Node.js
- **框架**: Express.js
- **資料庫**: MongoDB with Mongoose (ODM)
- **身份驗證**: Passport.js (Strategies: `passport-jwt`, `passport-local`)
- **密碼加密**: bcrypt
- **檔案上傳**: Multer, Cloudinary
- **資料驗證**: express-validator, validator
- **環境變數管理**: dotenv
- **CORS 處理**: cors
- **開發工具**: Nodemon, ESLint, Prettier

## 📂 專案結構 (部分)

```
├── controllers/    # 控制器：處理請求、執行業務邏輯
├── middlewares/    # 中間件：如身份驗證 (auth.js)、檔案上傳 (upload.js)
├── models/         # Mongoose 模型：定義資料庫結構 (User, Job, Resume, etc.)
├── routes/         # 路由：定義 API 端點
├── index.js        # 應用程式進入點
└── package.json    # 專案依賴與腳本設定
```

## 🔑 API 端點概覽

以下是本專案提供的部分主要 API 路由：

- `POST /users` - 註冊新使用者
- `POST /users/login` - 使用者登入
- `GET /users/me` - (需驗證) 獲取當前使用者資料
- `PATCH /users/me` - (需驗證) 更新當前使用者資料

- `POST /jobs` - (需驗證/旅宿主人) 建立新職缺
- `GET /jobs` - 獲取所有公開職缺
- `GET /jobs/:id` - 獲取單一職缺詳情
- `PATCH /jobs/:id` - (需驗證/旅宿主人) 更新職缺

- `POST /resumes` - (需驗證/背包客) 建立履歷
- `GET /resumes` - (需驗證/旅宿主人) 獲取所有公開履歷
- `GET /resumes/user/:userId` - 獲取特定使用者的履歷
- `PATCH /resumes/me` - (需驗證/背包客) 更新自己的履歷

- `POST /applications` - (需驗證/背包客) 提交應徵
- `GET /applications/my` - (需驗證) 獲取我的應徵/收到的應徵
- `PATCH /applications/:id/status` - (需驗證) 更新應徵狀態

- `POST /invitations` - (需驗證/旅宿主人) 發送邀請
- `GET /invitations/my` - (需驗證) 獲取我的邀請/收到的邀請
- `PATCH /invitations/:id/status` - (需驗-證) 更新邀請狀態

> **注意**: 這不是完整的 API 文件，僅為快速參考。

## 🚀 快速開始

請遵循以下步驟來設定並在本機執行此專案。

### 1. 環境準備

請確保您的開發環境已安裝 Node.js (建議版本 18.x 或以上) 和 MongoDB。

### 2. 複製專案

```bash
git clone https://github.com/your-username/IsandRoaming-back-main.git
cd IsandRoaming-back-main
```

### 3. 安裝依賴套件

```bash
npm install
```

### 4. 環境變數

在專案根目錄建立一個 `.env` 檔案。這是應用程式讀取重要設定（如資料庫連線字串和密鑰）的地方。請參考 `.env.example` (如果有的話) 或以下範本填入您的設定：

```.env
# MongoDB 連線字串
MONGO_URI=mongodb://localhost:27017/island-roaming

# JWT 密鑰 (請使用一個複雜且隨機的字串)
JWT_SECRET=YOUR_SUPER_SECRET_KEY

# Cloudinary 服務憑證
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

### 5. 啟動開發伺服器

執行以下指令來啟動伺服器。伺服器將會運行在 `http://localhost:4000` (或您在程式中設定的埠號)，並使用 `nodemon` 在檔案變更時自動重啟。

```bash
npm run dev
```

伺服器啟動後，前端應用程式即可與其進行 API 交互。
