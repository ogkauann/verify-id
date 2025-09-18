#!/bin/bash

# Script de configuração da Plataforma de Verificação de Identidade
# Este script configura o ambiente de desenvolvimento

set -e

echo "🚀 Configurando a Plataforma de Verificação de Identidade..."

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Função para imprimir mensagens coloridas
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Verificar se Node.js está instalado
check_node() {
    if ! command -v node &> /dev/null; then
        print_error "Node.js não está instalado. Por favor, instale Node.js 18+ primeiro."
        exit 1
    fi
    
    NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 18 ]; then
        print_error "Node.js versão 18+ é necessário. Versão atual: $(node --version)"
        exit 1
    fi
    
    print_success "Node.js $(node --version) encontrado"
}

# Verificar se PostgreSQL está instalado
check_postgres() {
    if ! command -v psql &> /dev/null; then
        print_warning "PostgreSQL não encontrado. Instalando via Docker..."
        return 1
    fi
    print_success "PostgreSQL encontrado"
    return 0
}

# Verificar se Redis está instalado
check_redis() {
    if ! command -v redis-server &> /dev/null; then
        print_warning "Redis não encontrado. Instalando via Docker..."
        return 1
    fi
    print_success "Redis encontrado"
    return 0
}

# Instalar dependências
install_dependencies() {
    print_status "Instalando dependências do projeto..."
    
    # Instalar dependências raiz
    npm install
    
    # Instalar dependências do backend
    print_status "Instalando dependências do backend..."
    cd backend
    npm install
    cd ..
    
    # Instalar dependências do frontend
    print_status "Instalando dependências do frontend..."
    cd frontend
    npm install
    cd ..
    
    print_success "Dependências instaladas com sucesso!"
}

# Configurar banco de dados
setup_database() {
    print_status "Configurando banco de dados..."
    
    if check_postgres; then
        # Tentar criar banco de dados
        createdb verificacao_db 2>/dev/null || print_warning "Banco de dados já existe ou erro na criação"
        print_success "Banco de dados configurado"
    else
        print_warning "Usando Docker para PostgreSQL"
    fi
}

# Configurar Redis
setup_redis() {
    print_status "Configurando Redis..."
    
    if ! check_redis; then
        print_warning "Usando Docker para Redis"
    fi
}

# Configurar arquivos de ambiente
setup_env_files() {
    print_status "Configurando arquivos de ambiente..."
    
    # Backend .env
    if [ ! -f backend/.env ]; then
        cp backend/env.example backend/.env
        print_success "Arquivo backend/.env criado"
    else
        print_warning "Arquivo backend/.env já existe"
    fi
    
    # Frontend .env.local
    if [ ! -f frontend/.env.local ]; then
        cat > frontend/.env.local << EOF
NEXT_PUBLIC_API_URL=http://localhost:3001
EOF
        print_success "Arquivo frontend/.env.local criado"
    else
        print_warning "Arquivo frontend/.env.local já existe"
    fi
}

# Criar diretórios necessários
create_directories() {
    print_status "Criando diretórios necessários..."
    
    mkdir -p backend/uploads/documents
    mkdir -p backend/uploads/selfies
    mkdir -p backend/uploads/liveness
    
    print_success "Diretórios criados"
}

# Executar migrações do banco
run_migrations() {
    print_status "Executando migrações do banco de dados..."
    
    # Em desenvolvimento, o TypeORM vai criar as tabelas automaticamente
    print_success "Migrações configuradas (executarão automaticamente no primeiro start)"
}

# Iniciar serviços com Docker (se necessário)
start_docker_services() {
    if ! check_postgres || ! check_redis; then
        print_status "Iniciando serviços com Docker..."
        
        if command -v docker &> /dev/null; then
            if command -v docker-compose &> /dev/null; then
                docker-compose up -d postgres redis
                print_success "Serviços Docker iniciados"
            else
                print_error "Docker Compose não encontrado"
                exit 1
            fi
        else
            print_error "Docker não encontrado. Instale Docker para continuar."
            exit 1
        fi
    fi
}

# Função principal
main() {
    echo "=========================================="
    echo "  Plataforma de Verificação de Identidade"
    echo "  Setup de Desenvolvimento"
    echo "=========================================="
    echo ""
    
    # Verificações
    check_node
    
    # Configuração
    install_dependencies
    setup_env_files
    create_directories
    setup_database
    setup_redis
    start_docker_services
    run_migrations
    
    echo ""
    echo "=========================================="
    print_success "Setup concluído com sucesso!"
    echo "=========================================="
    echo ""
    echo "Próximos passos:"
    echo "1. Configure as variáveis de ambiente em backend/.env"
    echo "2. Configure as variáveis de ambiente em frontend/.env.local"
    echo "3. Execute 'npm run dev' para iniciar o desenvolvimento"
    echo ""
    echo "URLs de desenvolvimento:"
    echo "  Frontend: http://localhost:3000"
    echo "  Backend:  http://localhost:3001"
    echo "  API Docs: http://localhost:3001/api/docs"
    echo ""
    echo "Para produção, execute 'docker-compose up -d'"
    echo ""
}

# Executar função principal
main "$@"

