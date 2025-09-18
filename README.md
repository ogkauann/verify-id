# Plataforma de Verificação de Identidade para Comunidade WhatsApp

Uma plataforma web completa para verificação de identidade que permite acesso controlado a comunidades WhatsApp exclusivas para perfis verificados.

## 🎯 Objetivo

Garantir que apenas pessoas reais e verificadas tenham acesso à comunidade, prevenindo impersonação através de um processo rigoroso de verificação de identidade.

## ✨ Funcionalidades

### Para Usuários
- **Cadastro Seguro**: Email, senha e número de telefone
- **Upload de Documentos**: RG, CNH ou Passaporte (frente e verso)
- **Verificação Facial**: Selfie com liveness detection
- **Confirmação SMS**: OTP por SMS para validação do telefone
- **Acesso ao WhatsApp**: Link/QR único para entrar no grupo após aprovação

### Para Administradores
- **Painel de Controle**: Dashboard com estatísticas em tempo real
- **Revisão Manual**: Aprovação/rejeição de verificações
- **Gestão de Usuários**: Visualização e controle de status
- **Auditoria Completa**: Logs imutáveis de todas as operações
- **Exportação de Dados**: Relatórios em CSV

### Medidas Anti-Impersonação
- ✅ Liveness obrigatório (piscar, virar cabeça)
- ✅ Face match com threshold conservador (0.75–0.85)
- ✅ OCR + validação cruzada com cadastro
- ✅ Device fingerprinting & IP analysis
- ✅ Detecção de imagens manipuladas
- ✅ Verificação de duplicidade na base
- ✅ Selfie com documento + código temporário
- ✅ Checagem de metadados de fotos
- ✅ Autenticação em duas etapas (SMS OTP + email)

## 🏗️ Arquitetura

### Backend (NestJS)
- **Framework**: NestJS com TypeScript
- **Banco de Dados**: PostgreSQL + Redis
- **Autenticação**: JWT com Passport
- **Upload**: AWS S3 (criptografia SSE)
- **Filas**: Bull Queue com Redis
- **Documentação**: Swagger/OpenAPI
- **Segurança**: Helmet, Rate Limiting, CORS

### Frontend (Next.js)
- **Framework**: Next.js 14 com TypeScript
- **Styling**: Tailwind CSS
- **Formulários**: React Hook Form
- **Estado**: React Query
- **Notificações**: React Hot Toast
- **Responsivo**: Mobile-first design

### Integrações
- **SMS**: Twilio (configurável)
- **WhatsApp**: Business API
- **KYC**: Onfido/Veriff (configurável)
- **Armazenamento**: AWS S3

## 🚀 Instalação e Configuração

### Pré-requisitos
- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- npm ou yarn

### 1. Clone o repositório
```bash
git clone <repository-url>
cd verificacao-api
```

### 2. Instale as dependências
```bash
npm run install:all
```

### 3. Configure o banco de dados
```bash
# PostgreSQL
createdb verificacao_db

# Redis (opcional, pode usar Docker)
docker run -d -p 6379:6379 redis:alpine
```

### 4. Configure as variáveis de ambiente
```bash
# Backend
cd backend
cp env.example .env
# Edite o arquivo .env com suas configurações

# Frontend
cd ../frontend
cp .env.example .env.local
# Edite o arquivo .env.local com suas configurações
```

### 5. Execute as migrações
```bash
cd backend
npm run typeorm:run
```

### 6. Inicie os serviços
```bash
# Desenvolvimento (ambos simultaneamente)
npm run dev

# Ou individualmente
npm run dev:backend
npm run dev:frontend
```

## 📁 Estrutura do Projeto

```
verificacao-api/
├── backend/                 # API NestJS
│   ├── src/
│   │   ├── modules/         # Módulos da aplicação
│   │   │   ├── auth/        # Autenticação
│   │   │   ├── users/       # Gestão de usuários
│   │   │   ├── documents/   # Upload e processamento
│   │   │   ├── verification/# Verificação facial
│   │   │   ├── otp/         # SMS OTP
│   │   │   ├── whatsapp/    # Integração WhatsApp
│   │   │   ├── admin/       # Painel administrativo
│   │   │   └── audit/       # Logs de auditoria
│   │   ├── config/          # Configurações
│   │   └── main.ts          # Entry point
│   ├── package.json
│   └── tsconfig.json
├── frontend/                # App Next.js
│   ├── src/
│   │   ├── pages/           # Páginas da aplicação
│   │   ├── components/      # Componentes reutilizáveis
│   │   ├── utils/           # Utilitários
│   │   └── styles/          # Estilos globais
│   ├── package.json
│   └── next.config.js
├── package.json             # Root package.json
└── README.md
```

## 🔧 Configuração de Ambiente

### Variáveis do Backend (.env)
```env
# Banco de Dados
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=password
DB_NAME=verificacao_db

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRES_IN=24h

# AWS S3
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
AWS_REGION=us-east-1
AWS_S3_BUCKET=verificacao-documents

# Twilio SMS
TWILIO_ACCOUNT_SID=your-twilio-account-sid
TWILIO_AUTH_TOKEN=your-twilio-auth-token
TWILIO_PHONE_NUMBER=+1234567890

# WhatsApp Business API
WHATSAPP_ACCESS_TOKEN=your-whatsapp-access-token
WHATSAPP_PHONE_NUMBER_ID=your-phone-number-id
WHATSAPP_GROUP_ID=your-group-id
```

## 📱 Fluxo do Usuário

1. **Cadastro**: Email, senha, telefone
2. **Dados Pessoais**: Nome, data nascimento, CPF, endereço
3. **Upload Documentos**: Frente e verso do RG/CNH/Passaporte
4. **Verificação Facial**: Selfie + liveness detection
5. **Confirmação SMS**: Código OTP por SMS
6. **Processamento**: OCR + face match + liveness check
7. **Aprovação**: Automática ou revisão manual
8. **Acesso**: Link/QR único para grupo WhatsApp

## 🔒 Segurança e Compliance

### LGPD (Lei Geral de Proteção de Dados)
- ✅ Consentimento explícito para dados sensíveis
- ✅ Política de retenção clara
- ✅ Criptografia em trânsito e repouso
- ✅ Controle de acesso baseado em papéis (RBAC)
- ✅ Logs de auditoria imutáveis
- ✅ Direito ao esquecimento

### Medidas de Segurança
- Rate limiting por IP e usuário
- Validação rigorosa de entrada
- Sanitização de dados
- Headers de segurança (Helmet)
- CORS configurado
- Validação de tipos (TypeScript)

## 🧪 Testes

```bash
# Backend
cd backend
npm run test
npm run test:e2e

# Frontend
cd frontend
npm run test
npm run test:e2e
```

## 🚀 Deploy

### Docker
```bash
# Build das imagens
docker-compose build

# Executar em produção
docker-compose up -d
```

### AWS/Cloud
- Backend: ECS/EKS com Load Balancer
- Frontend: Vercel/Netlify
- Banco: RDS PostgreSQL
- Cache: ElastiCache Redis
- Storage: S3 com CloudFront
- Monitoramento: CloudWatch

## 📊 Monitoramento

- **Logs**: Winston + ELK Stack
- **Métricas**: Prometheus + Grafana
- **Erros**: Sentry
- **Performance**: APM tools

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está licenciado sob a Licença MIT - veja o arquivo [LICENSE](LICENSE) para detalhes.

## 📞 Suporte

- Email: suporte@verificacao.com
- Documentação: [docs.verificacao.com](https://docs.verificacao.com)
- Issues: [GitHub Issues](https://github.com/verificacao/issues)

## 🎯 Roadmap

### Próximas Funcionalidades
- [ ] Integração com mais provedores KYC
- [ ] Suporte a múltiplos idiomas
- [ ] App mobile nativo
- [ ] Verificação por biometria
- [ ] Integração com blockchain
- [ ] API pública para terceiros

---

**Desenvolvido com ❤️ para garantir segurança e confiança em comunidades digitais.**

