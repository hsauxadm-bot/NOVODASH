# GasTech ERP + FSM - Sistema de Gestão Empresarial

Sistema completo de Gestão Empresarial + Field Service Management (FSM) para empresas de instalação de tubulações e centrais de gás combustível.

## 🚀 Tecnologias Utilizadas

### Backend
- **FastAPI** - Framework web moderno e rápido
- **MongoDB** - Banco de dados NoSQL
- **Motor** - Driver assíncrono para MongoDB
- **Pydantic** - Validação de dados
- **JWT + Bcrypt** - Autenticação e segurança
- **Emergent Auth** - Autenticação social com Google

### Frontend
- **React 19** - Framework JavaScript
- **React Router** - Roteamento
- **Axios** - Cliente HTTP
- **Shadcn/UI** - Componentes UI modernos
- **Tailwind CSS** - Estilização
- **Sonner** - Notificações toast
- **React Leaflet** - Mapas (OpenStreetMap)
- **React Signature Canvas** - Captura de assinatura digital

## 📦 Estrutura do Projeto

```
/app
├── backend/
│   ├── server.py          # API FastAPI principal
│   ├── requirements.txt   # Dependências Python
│   └── .env              # Variáveis de ambiente
├── frontend/
│   ├── src/
│   │   ├── components/   # Componentes reutilizáveis
│   │   ├── pages/        # Páginas da aplicação
│   │   ├── App.js        # Componente principal
│   │   └── App.css       # Estilos globais
│   ├── package.json      # Dependências Node.js
│   └── .env             # Variáveis de ambiente
└── README_SISTEMA.md     # Esta documentação
```

## 👥 Perfis de Usuário

### 1. Administrador
- Acesso completo ao sistema
- Dashboard com KPIs financeiros
- Gestão de todos os módulos

### 2. Financeiro
- Módulo financeiro completo
- Aprovação de despesas de campo
- Relatórios financeiros

### 3. RH / Administrativo
- Gestão de funcionários
- Controle de férias e habilidades
- Escalas e equipes

### 4. Vendas / Comercial
- CRM completo
- Gestão de leads e funil de vendas
- Criação de orçamentos
- Vinculação com OS

### 5. Técnico de Campo
- App móvel (PWA)
- Visualização de OS atribuídas
- Atualização de status em tempo real
- Preenchimento de checklists
- Lançamento de despesas em campo
- Captura de fotos e assinatura

## 🎯 Módulos Principais

### 1. 💰 Módulo Financeiro
- **Contas a Pagar e Receber**
  - Lançamentos financeiros categorizados
  - Controle de vencimentos
  - Formas de pagamento

- **Fluxo de Caixa**
  - Projeção de entradas e saídas
  - Saldo projetado
  - Visões diária, semanal e mensal

- **Despesas de Campo**
  - Lançamento móvel pelos técnicos
  - Upload de comprovantes
  - Workflow de aprovação
  - Integração com contas a pagar

### 2. 👥 Módulo de RH
- Cadastro completo de funcionários
- Gestão de férias e ausências
- Controle de habilidades e certificações
- Alertas de vencimento de certificações

### 3. 📈 Módulo CRM e Vendas
- **Gestão de Clientes**
  - Clientes residenciais, comerciais e industriais
  - Dados de contato completos
  - Histórico de serviços

- **Funil de Vendas (Leads)**
  - Etapas: Prospecção → Orçamento → Negociação → Fechamento
  - Kanban visual
  - Acompanhamento de conversões

- **Orçamentos**
  - Cálculo automático (Mão de obra + Materiais)
  - Status: Enviado, Aprovado, Rejeitado
  - Geração de PDF (preparado)
  - Vinculação com clientes

### 4. 👷 Módulo FSM (Core)
- **Ordens de Serviço**
  - Tipos: Instalação, Manutenção, Vistoria, Emergencial
  - Prioridades: Baixa, Média, Alta, Crítica
  - Status workflow completo
  - Atribuição de técnicos
  - Materiais previstos
  - Dados de localização (GPS)

- **App do Técnico (PWA)**
  - Interface mobile-first
  - Lista de OS atribuídas
  - Botões de ação por status:
    - Iniciar Deslocamento
    - Iniciar Execução
    - Pausar / Retomar
    - Concluir com checklist

- **Checklist Digital**
  - Itens configuráveis por tipo de serviço
  - Status: OK, Não OK, N/A
  - Observações gerais
  - Upload de fotos (antes/depois)
  - Assinatura digital do cliente
  - Geração de relatório final

### 5. 📍 Roteirização
- Localização GPS em tempo real (preparado)
- Integração com OpenStreetMap
- Botão "Ver Rota" que abre mapa externo
- Otimização de rotas (preparado)

### 6. 📊 Dashboard Gerencial
- **KPIs Principais**
  - Total de OS (abertas, concluídas)
  - Receita e Despesa do mês
  - Resultado financeiro

- **Gráficos**
  - OS por status
  - OS por tipo de serviço
  - Distribuição de receitas

- **Relatórios**
  - Produtividade por técnico
  - Tempo médio de conclusão
  - Eficiência operacional

## 🔐 Autenticação

O sistema possui **autenticação dupla**:

### 1. JWT Tradicional (Email/Senha)
- Registro de novos usuários
- Login com email e senha
- Senha criptografada com bcrypt
- Token armazenado em cookie httpOnly

### 2. Emergent Auth (Google Social Login)
- Login rápido com conta Google
- Sem necessidade de senha
- Integração automática

## 🎨 Interface

- **Design profissional** azul/cinza corporativo
- **Responsivo** para desktop, tablet e mobile
- **Sidebar** com navegação por módulos
- **Header** com perfil do usuário
- **Tema** claro com elementos modernos
- **Animações** suaves em transições
- **Badges coloridos** para status e prioridades

## 🚦 Como Usar

### Contas de Teste

**Administrador:**
- Email: admin@gastech.com
- Senha: admin123

**Técnico:**
- Email: tecnico@gastech.com
- Senha: tecnico123

### Fluxo Básico

1. **Login** - Acesse com uma das contas acima
2. **Dashboard** - Visualize KPIs e resumo
3. **Clientes** - Cadastre clientes
4. **Leads** - Gerencie prospects no funil
5. **Orçamentos** - Crie propostas comerciais
6. **OS** - Crie ordens de serviço
7. **App Técnico** - Use como técnico em campo
8. **Despesas** - Lance e aprove despesas

### Workflow de OS (Campo)

1. Administrador/Vendas cria OS e atribui técnico
2. Técnico visualiza OS no App Técnico
3. Técnico clica "Iniciar Deslocamento"
4. Ao chegar, clica "Iniciar Execução"
5. Durante execução, pode "Pausar" se necessário
6. Ao finalizar, clica "Concluir"
7. Preenche checklist digital
8. Adiciona fotos e coleta assinatura
9. OS marcada como "Concluída"
10. Administrador/Financeiro revisa e fatura

## 📱 PWA (Progressive Web App)

O sistema é configurado como PWA, permitindo:
- Instalação no smartphone
- Ícone na tela inicial
- Funcionamento offline (preparado)
- Notificações push (preparado)
- Experiência nativa

## 🔄 APIs Principais

### Autenticação
- `POST /api/auth/register` - Registrar usuário
- `POST /api/auth/login` - Login JWT
- `GET /api/auth/me` - Usuário atual
- `POST /api/auth/logout` - Logout
- `POST /api/auth/emergent/session` - Login Google

### CRM
- `GET /api/clientes` - Listar clientes
- `POST /api/clientes` - Criar cliente
- `GET /api/leads` - Listar leads
- `POST /api/leads` - Criar lead
- `GET /api/orcamentos` - Listar orçamentos
- `POST /api/orcamentos` - Criar orçamento

### Ordens de Serviço
- `GET /api/os` - Listar OS
- `POST /api/os` - Criar OS
- `GET /api/os/{id}` - Detalhes da OS
- `PATCH /api/os/{id}/status` - Atualizar status
- `GET /api/os/{id}/checklist` - Obter checklist
- `POST /api/os/{id}/checklist` - Salvar checklist

### Despesas
- `GET /api/despesas-campo` - Listar despesas
- `POST /api/despesas-campo` - Lançar despesa
- `PATCH /api/despesas-campo/{id}/aprovar` - Aprovar/Rejeitar

### Dashboard
- `GET /api/dashboard/kpis` - KPIs gerenciais
- `GET /api/dashboard/os-stats` - Estatísticas de OS

## 🎯 Dados Mockados

O sistema vem com dados de exemplo:
- 2 usuários (admin + técnico)
- 3 clientes
- 2 ordens de serviço
- Dados financeiros simulados

Para popular o banco: `POST /api/seed-data`

## 🔧 Próximos Passos (Evolução)

### Módulos Financeiros Avançados
- [ ] Integração real com NFS-e
- [ ] Cálculo automático de folha de pagamento
- [ ] Integração bancária (OFX)
- [ ] Conciliação automática

### FSM Avançado
- [ ] GPS tracking em tempo real
- [ ] Otimização automática de rotas
- [ ] Inventário móvel (baixa de estoque em campo)
- [ ] Offline-first no PWA

### Integrações
- [ ] WhatsApp Business API
- [ ] Email marketing
- [ ] Assinatura eletrônica (DocuSign)
- [ ] ERP integrations

### Relatórios
- [ ] Exportação para Excel/PDF
- [ ] Dashboards personalizáveis
- [ ] BI básico com gráficos avançados

## 📝 Observações Importantes

- Sistema desenvolvido com **dados mockados** para demonstração
- APIs de NFS-e e integrações externas estão **preparadas** mas não conectadas
- Localização GPS funciona mas tracking em tempo real requer implementação adicional
- Sistema pronto para evolução e integração com outros sistemas

## 🎉 Conclusão

Sistema completo e funcional de ERP + FSM, focado em empresas de instalação de gás, com módulos de:
- ✅ Autenticação (JWT + Google)
- ✅ Dashboard gerencial
- ✅ CRM e Vendas
- ✅ Ordens de Serviço
- ✅ App Técnico (PWA)
- ✅ Despesas em Campo
- ✅ Leads e Funil
- ✅ Orçamentos

Pronto para uso e evolução! 🚀
