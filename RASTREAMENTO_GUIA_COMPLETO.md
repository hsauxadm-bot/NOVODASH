# 📍 Guia Completo - Sistema de Rastreamento em Tempo Real

## 🎯 Como Funciona o Rastreamento

### Arquitetura do Sistema

```
┌─────────────────────────────────────────────────────────────┐
│                    SISTEMA DE RASTREAMENTO                   │
└─────────────────────────────────────────────────────────────┘

┌──────────────────┐         ┌──────────────────┐         ┌──────────────────┐
│  EQUIPE (Celular)│         │   BACKEND API    │         │  CENTRAL (Web)   │
│                  │         │  + WebSocket     │         │    Dashboard     │
│  /equipe-tracking│ ◄─────► │   MongoDB        │ ◄─────► │  /rastreamento   │
│                  │         │                  │         │                  │
│  - Captura GPS   │         │  - Armazena      │         │  - Visualiza     │
│  - Envia coords  │         │  - Retransmite   │         │    Mapa          │
│  - Chat          │         │  - Chat P2P      │         │  - Chat          │
└──────────────────┘         └──────────────────┘         └──────────────────┘
```

### Fluxo de Dados

1. **Equipe no Campo (Celular):**
   - Acessa `/equipe-tracking` no navegador do celular
   - Faz login com email e senha
   - Permite acesso ao GPS
   - Clica em "Iniciar Rastreamento"
   - GPS captura coordenadas a cada 30 segundos
   - Coordenadas são enviadas automaticamente para o backend

2. **Backend (Servidor):**
   - Recebe coordenadas via POST `/api/rastreamento/localizacao`
   - Armazena no MongoDB (coleção `localizacoes`)
   - Retransmite via WebSocket para dashboards conectados
   - Gerencia mensagens de chat entre equipe e central

3. **Central (Dashboard Web):**
   - Acessa `/rastreamento` no navegador
   - Vê mapa com marcadores das equipes
   - Marcadores atualizam em tempo real via WebSocket
   - Pode conversar com equipes via chat
   - Vê status: online/offline, bateria, última atualização

---

## 🚀 Como Usar (Passo a Passo)

### Parte 1: Configurar Google Maps (Uma vez)

1. Faça login como admin no sistema
2. Vá em **"Gestão Administrativa → Configurações"**
3. Siga as instruções na tela para obter API Key do Google Maps:
   - Acesse: https://console.cloud.google.com/
   - Crie projeto
   - Vá em "APIs e Serviços → Credenciais"
   - Crie uma "Chave de API"
   - Habilite: **Maps JavaScript API** (obrigatória)
   - Cole a chave na tela de configurações
4. Clique em "Salvar"

---

### Parte 2: Rastrear Equipes (Uso Diário)

#### 📱 **No Celular da Equipe:**

1. Abra o navegador (Chrome, Safari, etc.)
2. Acesse: `https://field-service-erp.preview.emergentagent.com/equipe-tracking`
3. Faça login:
   - **Email:** `equipe.teste@gastech.com`
   - **Senha:** `teste123`
4. Permita acesso à localização quando solicitado
5. Clique em **"Iniciar Rastreamento"** (botão verde)
6. ✅ Pronto! A localização está sendo enviada automaticamente

**Instruções importantes para a equipe:**
- Mantenha o GPS do celular ativado
- Mantenha a tela ligada durante o rastreamento
- Conexão com internet (3G/4G/WiFi) necessária
- A localização é enviada a cada 30 segundos

#### 💻 **No Computador da Central:**

1. Faça login como admin
2. Vá em **"Frota e Logística → Rastreamento"**
3. Você verá:
   - Mapa com marcadores das equipes
   - 🟢 Verde = Equipe online (última atualização < 5 min)
   - ⚫ Cinza = Equipe offline
4. **Para localizar uma equipe:**
   - Clique no botão "Localizar" no card da equipe
   - O mapa centraliza na posição da equipe
5. **Para conversar com uma equipe:**
   - Clique no botão "Chat"
   - Digite e envie mensagens em tempo real

---

## 📋 Credenciais de Teste

### Equipe (Celular):
- **Email:** `equipe.teste@gastech.com`
- **Senha:** `teste123`
- **URL:** `/equipe-tracking`

### Central (Admin):
- **Email:** `admin@gastech.com`
- **Senha:** `admin123`
- **URL:** `/rastreamento`

---

## 🔧 Funcionalidades Implementadas

### ✅ Página de Equipe (`/equipe-tracking`)
- ✅ Login seguro com email e senha
- ✅ Interface mobile-first (otimizada para celular)
- ✅ Captura automática de GPS do dispositivo
- ✅ Envio de coordenadas a cada 30 segundos
- ✅ Status de conexão (Conectado/Desconectado)
- ✅ Indicador de bateria do celular
- ✅ Chat integrado com a central
- ✅ Botões "Iniciar" e "Pausar" rastreamento
- ✅ Informações de precisão GPS
- ✅ Timestamp de último envio

### ✅ Dashboard Central (`/rastreamento`)
- ✅ Mapa interativo do Google Maps
- ✅ Marcadores coloridos por status (online/offline)
- ✅ InfoWindow ao clicar no marcador
- ✅ Painel lateral com lista de equipes
- ✅ Badges de status com cores
- ✅ Botão "Localizar" (centraliza no mapa)
- ✅ Botão "Chat" (abre conversa P2P)
- ✅ Atualização em tempo real via WebSocket
- ✅ Indicadores de bateria
- ✅ Contador de mensagens não lidas

### ✅ Backend
- ✅ Endpoint de login de equipes
- ✅ Endpoint de registro de dispositivos
- ✅ Endpoint de envio de localização
- ✅ Endpoint de status das equipes
- ✅ WebSocket para comunicação bidirecional
- ✅ Sistema de mensagens P2P
- ✅ Armazenamento de histórico de localizações
- ✅ Gestão de configurações (API Key Google Maps)

---

## 📊 Dados de Teste Criados

- **4 equipes** cadastradas no sistema
- **4 dispositivos** registrados
- **12 localizações** históricas (Salvador, Bahia)
- **1 equipe de teste** com login funcional

---

## 🎯 Próximos Passos Recomendados

### Para Produção:

1. **Criar Equipes Reais:**
   ```bash
   # Via interface web (já implementado)
   # Ou via API: POST /api/equipes
   ```

2. **Distribuir Link para Equipes:**
   - Envie o link `/equipe-tracking` para as equipes
   - Forneça credenciais de login (email/senha)
   - Treine as equipes no uso

3. **Monitoramento:**
   - Acompanhe equipes pelo dashboard `/rastreamento`
   - Use chat para comunicação instantânea

### Melhorias Futuras (Opcional):

- [ ] App PWA instalável (ícone na tela inicial)
- [ ] Notificações push
- [ ] Histórico de trajeto (replay)
- [ ] Relatórios de deslocamento
- [ ] Geocerca (alertas ao sair de áreas)
- [ ] Modo offline (sincroniza quando reconectar)

---

## ⚠️ Requisitos e Limitações

### Requisitos:
- ✅ API Key válida do Google Maps
- ✅ Celular com GPS ativado
- ✅ Permissão de localização no navegador
- ✅ Conexão com internet (3G/4G/WiFi)
- ✅ Navegador moderno (Chrome, Safari, Firefox)

### Limitações Técnicas:
- Celular deve estar com tela ligada para rastreamento contínuo
- Consumo de bateria moderado (devido ao GPS)
- Requer conexão com internet constante
- Precisão depende do GPS do dispositivo (10-50m típico)

### Privacidade e Segurança:
- ✅ Localização só é capturada quando equipe inicia rastreamento
- ✅ Login com senha criptografada
- ✅ Dados armazenados de forma segura no MongoDB
- ✅ Comunicação via HTTPS
- ✅ WebSocket seguro (WSS)

---

## 🐛 Resolução de Problemas

### Problema: "Erro ao acessar GPS"
**Solução:**
1. Verifique se GPS está ativado no celular
2. Dê permissão de localização ao navegador
3. Recarregue a página e tente novamente

### Problema: "Desconectado"
**Solução:**
1. Verifique conexão com internet
2. Recarregue a página
3. WebSocket reconecta automaticamente após 5s

### Problema: "Mapa não carrega"
**Solução:**
1. Verifique se API Key do Google Maps está configurada
2. Verifique se Maps JavaScript API está habilitada no Google Cloud
3. Veja console do navegador para erros

### Problema: "Equipe não aparece no mapa"
**Solução:**
1. Equipe deve ter iniciado o rastreamento
2. Aguarde até 30 segundos para primeira atualização
3. Verifique se equipe está conectada (status no dashboard)

---

## 📱 URLs Importantes

| Descrição | URL | Acesso |
|-----------|-----|--------|
| Dashboard Central | `/rastreamento` | Admin/Supervisor |
| Tracking de Equipe | `/equipe-tracking` | Equipes de Campo |
| Configurações | `/configuracoes` | Admin |

---

## 🎉 Sistema 100% Funcional!

O sistema de rastreamento está **completamente implementado e testado**. Agora você pode:

1. ✅ Configurar API Key do Google Maps
2. ✅ Criar equipes com login/senha
3. ✅ Equipes podem rastrear via celular
4. ✅ Central monitora em tempo real no mapa
5. ✅ Comunicação via chat integrado

**Basta configurar a API Key e começar a usar!** 🚀

---

**Desenvolvido com ❤️ para GasTech ERP/FSM**
