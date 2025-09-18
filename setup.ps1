# Script de configuração da Plataforma de Verificação de Identidade
# Este script configura o ambiente de desenvolvimento no Windows

param(
    [switch]$SkipDocker,
    [switch]$Help
)

if ($Help) {
    Write-Host "Script de setup da Plataforma de Verificação de Identidade" -ForegroundColor Blue
    Write-Host ""
    Write-Host "Parâmetros:"
    Write-Host "  -SkipDocker    Pula a verificação do Docker"
    Write-Host "  -Help          Mostra esta ajuda"
    Write-Host ""
    exit 0
}

# Funções para output colorido
function Write-Status {
    param([string]$Message)
    Write-Host "[INFO] $Message" -ForegroundColor Blue
}

function Write-Success {
    param([string]$Message)
    Write-Host "[SUCCESS] $Message" -ForegroundColor Green
}

function Write-Warning {
    param([string]$Message)
    Write-Host "[WARNING] $Message" -ForegroundColor Yellow
}

function Write-Error {
    param([string]$Message)
    Write-Host "[ERROR] $Message" -ForegroundColor Red
}

# Verificar se Node.js está instalado
function Test-Node {
    try {
        $nodeVersion = node --version
        $version = [int]($nodeVersion -replace 'v(\d+)\..*', '$1')
        
        if ($version -lt 18) {
            Write-Error "Node.js versão 18+ é necessário. Versão atual: $nodeVersion"
            exit 1
        }
        
        Write-Success "Node.js $nodeVersion encontrado"
    }
    catch {
        Write-Error "Node.js não está instalado. Por favor, instale Node.js 18+ primeiro."
        exit 1
    }
}

# Verificar se PostgreSQL está instalado
function Test-PostgreSQL {
    try {
        psql --version | Out-Null
        Write-Success "PostgreSQL encontrado"
        return $true
    }
    catch {
        Write-Warning "PostgreSQL não encontrado"
        return $false
    }
}

# Verificar se Redis está instalado
function Test-Redis {
    try {
        redis-server --version | Out-Null
        Write-Success "Redis encontrado"
        return $true
    }
    catch {
        Write-Warning "Redis não encontrado"
        return $false
    }
}

# Verificar se Docker está instalado
function Test-Docker {
    try {
        docker --version | Out-Null
        docker-compose --version | Out-Null
        Write-Success "Docker e Docker Compose encontrados"
        return $true
    }
    catch {
        Write-Warning "Docker não encontrado"
        return $false
    }
}

# Instalar dependências
function Install-Dependencies {
    Write-Status "Instalando dependências do projeto..."
    
    # Instalar dependências raiz
    npm install
    
    # Instalar dependências do backend
    Write-Status "Instalando dependências do backend..."
    Set-Location backend
    npm install
    Set-Location ..
    
    # Instalar dependências do frontend
    Write-Status "Instalando dependências do frontend..."
    Set-Location frontend
    npm install
    Set-Location ..
    
    Write-Success "Dependências instaladas com sucesso!"
}

# Configurar banco de dados
function Setup-Database {
    Write-Status "Configurando banco de dados..."
    
    if (Test-PostgreSQL) {
        try {
            createdb verificacao_db
            Write-Success "Banco de dados criado"
        }
        catch {
            Write-Warning "Banco de dados já existe ou erro na criação"
        }
    }
    else {
        Write-Warning "PostgreSQL não encontrado. Usando Docker."
    }
}

# Configurar Redis
function Setup-Redis {
    Write-Status "Configurando Redis..."
    
    if (-not (Test-Redis)) {
        Write-Warning "Redis não encontrado. Usando Docker."
    }
}

# Configurar arquivos de ambiente
function Setup-EnvFiles {
    Write-Status "Configurando arquivos de ambiente..."
    
    # Backend .env
    if (-not (Test-Path "backend\.env")) {
        Copy-Item "backend\env.example" "backend\.env"
        Write-Success "Arquivo backend\.env criado"
    }
    else {
        Write-Warning "Arquivo backend\.env já existe"
    }
    
    # Frontend .env.local
    if (-not (Test-Path "frontend\.env.local")) {
        @"
NEXT_PUBLIC_API_URL=http://localhost:3001
"@ | Out-File -FilePath "frontend\.env.local" -Encoding UTF8
        Write-Success "Arquivo frontend\.env.local criado"
    }
    else {
        Write-Warning "Arquivo frontend\.env.local já existe"
    }
}

# Criar diretórios necessários
function New-Directories {
    Write-Status "Criando diretórios necessários..."
    
    New-Item -ItemType Directory -Path "backend\uploads\documents" -Force | Out-Null
    New-Item -ItemType Directory -Path "backend\uploads\selfies" -Force | Out-Null
    New-Item -ItemType Directory -Path "backend\uploads\liveness" -Force | Out-Null
    
    Write-Success "Diretórios criados"
}

# Iniciar serviços com Docker
function Start-DockerServices {
    if (-not $SkipDocker) {
        if (Test-Docker) {
            Write-Status "Iniciando serviços com Docker..."
            docker-compose up -d postgres redis
            Write-Success "Serviços Docker iniciados"
        }
        else {
            Write-Warning "Docker não encontrado. Instale Docker Desktop para Windows."
        }
    }
}

# Função principal
function Main {
    Write-Host "==========================================" -ForegroundColor Cyan
    Write-Host "  Plataforma de Verificação de Identidade" -ForegroundColor Cyan
    Write-Host "  Setup de Desenvolvimento" -ForegroundColor Cyan
    Write-Host "==========================================" -ForegroundColor Cyan
    Write-Host ""
    
    # Verificações
    Test-Node
    
    # Configuração
    Install-Dependencies
    Setup-EnvFiles
    New-Directories
    Setup-Database
    Setup-Redis
    Start-DockerServices
    
    Write-Host ""
    Write-Host "==========================================" -ForegroundColor Cyan
    Write-Success "Setup concluído com sucesso!"
    Write-Host "==========================================" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Próximos passos:" -ForegroundColor White
    Write-Host "1. Configure as variáveis de ambiente em backend\.env" -ForegroundColor Gray
    Write-Host "2. Configure as variáveis de ambiente em frontend\.env.local" -ForegroundColor Gray
    Write-Host "3. Execute 'npm run dev' para iniciar o desenvolvimento" -ForegroundColor Gray
    Write-Host ""
    Write-Host "URLs de desenvolvimento:" -ForegroundColor White
    Write-Host "  Frontend: http://localhost:3000" -ForegroundColor Gray
    Write-Host "  Backend:  http://localhost:3001" -ForegroundColor Gray
    Write-Host "  API Docs: http://localhost:3001/api/docs" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Para produção, execute 'docker-compose up -d'" -ForegroundColor Gray
    Write-Host ""
}

# Executar função principal
Main

