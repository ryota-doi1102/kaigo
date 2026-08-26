# ---- build stage ----
FROM node:22-alpine AS build

WORKDIR /app

# backend と shared のみ依存関係をインストール
COPY package.json package-lock.json* ./
COPY backend/package.json ./backend/package.json
COPY shared/package.json ./shared/package.json
RUN npm ci --workspace=backend --workspace=shared

# ソースファイルをコピー（shared は @shared/* エイリアスで参照される）
COPY backend ./backend
COPY shared ./shared

# ビルド（tsconfig の rootDir=".." により出力は backend/dist/backend/src/ 以下）
WORKDIR /app/backend
RUN npm run build

# ---- production stage ----
FROM node:22-alpine AS production

ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json* ./
COPY backend/package.json ./backend/package.json
COPY shared/package.json ./shared/package.json
RUN npm ci --omit=dev --workspace=backend --workspace=shared

# ビルド成果物を backend/dist 配下に配置する（backend/node_modules 以下に
# 展開されたバージョン競合パッケージ（dotenv 等）を Node のモジュール解決が
# 辿れるよう、dist は backend/ 配下の階層を維持する）
COPY --from=build /app/backend/dist ./backend/dist

# マイグレーションファイルを配置
# migrate.ts の migrationsFolder: "./drizzle" は fs 呼び出しで CWD 基準に解決される。
# docker-compose exec のCWDはWORKDIR（/app）なので、/app/drizzle に置く必要がある
# （migrate.js 自身の場所からの相対パスではない点に注意）
COPY backend/drizzle ./drizzle

EXPOSE 3000

CMD ["node", "backend/dist/backend/src/index.js"]
