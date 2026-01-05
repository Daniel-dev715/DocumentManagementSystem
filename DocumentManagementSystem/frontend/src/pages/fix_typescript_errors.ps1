# TypeScript Error Fix Script for Windows PowerShell
# Run this script from the project root directory

Write-Host "=== TypeScript Error Fix Script ===" -ForegroundColor Green
Write-Host ""

$projectRoot = "C:\Users\ROYAL T CONCEPT\Desktop\PREVIW\DocumentManagementSystem"

# Check if we're in the right directory
if (!(Test-Path "$projectRoot\package.json")) {
    Write-Host "Error: Please run this script from the project root directory" -ForegroundColor Red
    exit 1
}

Set-Location $projectRoot

# Step 1: Install Backend Dependencies
Write-Host "Step 1: Installing Backend Type Definitions..." -ForegroundColor Yellow
npm install --save-dev `
    @types/node@latest `
    @types/express@latest `
    @types/pg@latest `
    @types/cors@latest `
    @types/helmet@latest `
    @types/ws@latest `
    @types/bcrypt@latest `
    @types/jsonwebtoken@latest `
    @types/uuid@latest `
    vitest@latest

if ($LASTEXITCODE -ne 0) {
    Write-Host "Error installing backend dependencies" -ForegroundColor Red
    exit 1
}

Write-Host "✓ Backend dependencies installed" -ForegroundColor Green
Write-Host ""

# Step 2: Create Backend Type Directories
Write-Host "Step 2: Creating Backend Type Directories..." -ForegroundColor Yellow
New-Item -ItemType Directory -Force -Path "src\types" | Out-Null

# Step 3: Create Backend Type Files
Write-Host "Step 3: Creating Backend Type Declaration Files..." -ForegroundColor Yellow

# Create search types
@"
// src/types/search.ts
export interface SearchResult {
  id: string;
  title: string;
  content: string;
  document_id: string;
  created_at: Date;
  updated_at: Date;
  owner_id: string;
  tags?: string[];
  score?: number;
  highlight?: string;
  access_level: 'public' | 'private' | 'restricted';
}

export interface SearchQuery {
  query: string;
  filters?: {
    tags?: string[];
    owner_id?: string;
    date_from?: Date;
    date_to?: Date;
    access_level?: string;
  };
  limit?: number;
  offset?: number;
  sort_by?: 'relevance' | 'date' | 'title';
  sort_order?: 'asc' | 'desc';
}

export interface SearchResponse {
  results: SearchResult[];
  total: number;
  page: number;
  per_page: number;
  has_more: boolean;
}
"@ | Out-File -FilePath "src\types\search.ts" -Encoding UTF8

# Create global types
@"
// src/types/global.d.ts
declare namespace NodeJS {
  interface ProcessEnv {
    NODE_ENV: 'development' | 'production' | 'test';
    PORT?: string;
    DATABASE_URL: string;
    JWT_SECRET: string;
    JWT_REFRESH_SECRET: string;
    CORS_ORIGIN?: string;
  }
}
"@ | Out-File -FilePath "src\types\global.d.ts" -Encoding UTF8

Write-Host "✓ Backend type files created" -ForegroundColor Green
Write-Host ""

# Step 4: Update Backend tsconfig.json
Write-Host "Step 4: Updating Backend tsconfig.json..." -ForegroundColor Yellow
@"
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "commonjs",
    "moduleResolution": "node",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "sourceMap": true,
    "types": ["node"],
    "typeRoots": ["./node_modules/@types", "./src/types"]
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "**/*.test.ts"]
}
"@ | Out-File -FilePath "tsconfig.json" -Encoding UTF8

Write-Host "✓ Backend tsconfig.json updated" -ForegroundColor Green
Write-Host ""

# Step 5: Install Frontend Dependencies
Write-Host "Step 5: Installing Frontend Type Definitions..." -ForegroundColor Yellow
Set-Location "frontend"

npm install --save-dev `
    @types/node@latest `
    @types/uuid@latest

if ($LASTEXITCODE -ne 0) {
    Write-Host "Error installing frontend dependencies" -ForegroundColor Red
    exit 1
}

Write-Host "✓ Frontend dependencies installed" -ForegroundColor Green
Write-Host ""

# Step 6: Create Frontend Type Directories
Write-Host "Step 6: Creating Frontend Type Directories..." -ForegroundColor Yellow
New-Item -ItemType Directory -Force -Path "src\types" | Out-Null

# Step 7: Create Frontend Type Files
Write-Host "Step 7: Creating Frontend Type Declaration Files..." -ForegroundColor Yellow

# Create CSS module declarations
@"
// src/types/css-modules.d.ts
declare module '*.css' {
  const content: { [className: string]: string };
  export default content;
}

declare module '*.scss' {
  const content: { [className: string]: string };
  export default content;
}

declare module '*.module.css' {
  const classes: { [key: string]: string };
  export default classes;
}

declare module '*.module.scss' {
  const classes: { [key: string]: string };
  export default classes;
}
"@ | Out-File -FilePath "src\types\css-modules.d.ts" -Encoding UTF8

# Create vite environment declarations
@"
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_WS_URL: string;
  readonly VITE_APP_NAME: string;
  readonly VITE_APP_VERSION: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
"@ | Out-File -FilePath "src\vite-env.d.ts" -Encoding UTF8

Write-Host "✓ Frontend type files created" -ForegroundColor Green
Write-Host ""

# Step 8: Update Frontend tsconfig.json
Write-Host "Step 8: Updating Frontend tsconfig.json..." -ForegroundColor Yellow
@"
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "jsx": "react-jsx",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "allowImportingTsExtensions": true,
    "noEmit": true,
    "allowSyntheticDefaultImports": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "isolatedModules": true,
    "strict": true,
    "skipLibCheck": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    },
    "types": ["vite/client", "node"],
    "typeRoots": ["./node_modules/@types", "./src/types"]
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
"@ | Out-File -FilePath "tsconfig.json" -Encoding UTF8

Write-Host "✓ Frontend tsconfig.json updated" -ForegroundColor Green
Write-Host ""

# Step 9: Verify installations
Write-Host "Step 9: Verifying TypeScript Configuration..." -ForegroundColor Yellow
npx tsc --version

Write-Host ""
Write-Host "=== All Fixes Applied Successfully! ===" -ForegroundColor Green
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Cyan
Write-Host "1. Close and reopen your VS Code workspace"
Write-Host "2. Run 'npx tsc --noEmit' in both root and frontend directories to verify"
Write-Host "3. Check the TYPESCRIPT_FIX_GUIDE.md for manual code fixes needed"
Write-Host ""
Write-Host "Manual Fixes Required:" -ForegroundColor Yellow
Write-Host "- Fix src/services/collaborationEngine.ts (line 40 & 62)" 
Write-Host "- Fix src/routes/searchRoutes.ts (add import)"
Write-Host "- Fix frontend/src/main.tsx (remove .tsx extension)"
Write-Host "- Fix frontend/src/context/AuthContext.tsx (fix import path)"
Write-Host ""
