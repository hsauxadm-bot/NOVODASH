# 📱 Guia Completo para Testar Rastreamento em Tempo Real

## ✅ Verificação Prévia

Seu sistema está 100% configurado:
- ✅ Usuário técnico: **João Silva** (tecnico@gastech.com)
- ✅ Equipe vinculada: **HS EQUIPE 01**
- ✅ Dispositivo cadastrado e ativo
- ✅ 393 localizações históricas no banco
- ✅ Sistema pronto para teste real

---

## 📱 PARTE 1: Teste no Celular (5 minutos)

### Passo 1: Acessar o Sistema
```
🌐 URL: https://field-service-erp.preview.emergentagent.com
```

Abra o navegador **Chrome** ou **Safari** no celular.

---

### Passo 2: Fazer Login
```
📧 Email: tecnico@gastech.com
🔒 Senha: tecnico123
```

**O que vai acontecer:**
- ✅ Login será bem-sucedido
- ✅ Você será **automaticamente** redirecionado para `/tecnico`
- ✅ Verá suas Ordens de Serviço

---

### Passo 3: Permitir Acesso à Localização

**Uma janela pop-up aparecerá:**
```
"realtime-fleet-3.preview.emergentagent.com" gostaria de acessar sua localização
                    [Bloquear]  [Permitir]
```

👉 **Clique em "Permitir"**

**⚠️ IMPORTANTE:**
- Se você clicar em "Bloquear", o rastreamento não funcionará
- Se bloqueou por engano, vá nas configurações do navegador e permita a localização

---

### Passo 4: Aguardar Inicialização do GPS (5-10 segundos)

**O que você verá:**

Após permitir a localização, em poucos segundos aparecerá um **card verde** no topo da tela:

```
┌────────────────────────────────────────────────┐
│ 📍 Rastreamento Ativo                          │
│ Precisão: 15m          🟢 Online    🔋 85%     │
│ Última atualização: 14:30:25                   │
└────────────────────────────────────────────────┘
```

**Indicadores:**
- 📍 Ícone de localização pulsante (animado)
- 🟢 Status: Online
- 🔋 Nível de bateria do celular
- Precisão do GPS em metros

---

### Passo 5: Confirmar Funcionamento

**Sinais de que está funcionando:**

✅ Card verde apareceu no topo
✅ Status mostra "🟢 Online"
✅ Precisão do GPS aparece (ex: 15m, 20m)
✅ Timestamp atualiza a cada 30 segundos

**Agora você pode:**
- Navegar normalmente pelo app
- Ver suas Ordens de Serviço
- O GPS continua funcionando em background
- A cada 30 segundos, sua localização é enviada automaticamente

---

## 💻 PARTE 2: Monitorar no Dashboard (Computador)

### Passo 1: Acessar Dashboard
```
1. Abra o navegador no computador
2. Acesse: https://field-service-erp.preview.emergentagent.com
3. Faça login como admin:
   📧 Email: admin@gastech.com
   🔒 Senha: admin123
```

---

### Passo 2: Ir para Rastreamento
```
Menu lateral → "Frota e Logística" → "Rastreamento"
```

---

### Passo 3: Aguardar Atualização (até 1 minuto)

**Primeira vez:**
- Aguarde até **1 minuto** para a primeira coordenada ser enviada
- O sistema envia a cada 30 segundos

**O que você verá:**

```
Equipes (5)

┌─────────────────────────────────────┐
│ ⚫ HS EQUIPE 01          Offline    │ ← Antes
│ Última atualização: 21:15:24       │
│ 🔋 Bateria: 75%                    │
│ [Localizar] [Chat]                 │
└─────────────────────────────────────┘

         ⬇️ Após 30-60 segundos ⬇️

┌─────────────────────────────────────┐
│ 🟢 HS EQUIPE 01          Online     │ ← Depois
│ Última atualização: 14:32:45       │
│ 🔋 Bateria: 85%                    │
│ [Localizar] [Chat]                 │
└─────────────────────────────────────┘
```

**Mudanças que você verá:**
- ⚫ Offline → 🟢 **Online**
- Timestamp atualiza com horário atual
- Bateria mostra nível do celular
- Badge cinza → Badge verde

---

### Passo 4: Localizar no Mapa

**Clique no botão "Localizar"**

O que acontece:
- ✅ Mapa centraliza na posição da equipe
- ✅ Marcador verde aparece no mapa
- ✅ InfoWindow mostra:
  - Nome da equipe
  - Status (Online/Offline)
  - Última atualização

---

### Passo 5: Testar Chat (Opcional)

**Clique no botão "Chat"**

Uma janela de chat abrirá:
```
┌─────────────────────────────────┐
│ 💬 HS EQUIPE 01                 │
│                                 │
│ [Área de mensagens]             │
│                                 │
│ [Digite sua mensagem...]  [▶]   │
└─────────────────────────────────┘
```

**Teste:**
1. Digite uma mensagem no dashboard
2. Clique em enviar
3. A equipe receberá em tempo real (via WebSocket)

---

## 🧪 Checklist de Teste

### No Celular:
- [ ] Login realizado com sucesso
- [ ] Redirecionado para `/tecnico`
- [ ] Permissão de localização concedida
- [ ] Card verde "Rastreamento Ativo" apareceu
- [ ] Status mostra "🟢 Online"
- [ ] Precisão do GPS visível (ex: 15m)
- [ ] Timestamp atualizando

### No Dashboard:
- [ ] Login como admin realizado
- [ ] Acessou "Rastreamento"
- [ ] Equipe "HS EQUIPE 01" visível
- [ ] Status mudou de ⚫ Offline para 🟢 Online
- [ ] Timestamp atualizado
- [ ] Bateria exibida corretamente
- [ ] Botão "Localizar" funciona
- [ ] Mapa centraliza na posição
- [ ] Marcador aparece no mapa

---

## ⚠️ Troubleshooting

### Problema: GPS não inicia no celular

**Soluções:**
1. Verifique se permitiu acesso à localização
2. Ative o GPS nas configurações do celular
3. Recarregue a página (F5 ou puxar para baixo)
4. Abra o console do navegador (Chrome → Menu → Mais ferramentas → Console)
5. Veja se há erros em vermelho

---

### Problema: Card verde não aparece

**Soluções:**
1. Aguarde 10 segundos (inicialização demora um pouco)
2. Verifique se está logado como técnico (não como admin)
3. Verifique se está na página `/tecnico`
4. Recarregue a página

---

### Problema: Equipe continua Offline no dashboard

**Possíveis causas:**
1. **Aguarde 1 minuto completo** - primeira atualização pode demorar
2. GPS do celular não está funcionando
3. Permissão de localização foi negada
4. Celular está sem internet
5. Técnico não está vinculado à equipe correta

**Verificações:**
```bash
# No celular, abra o console do navegador e veja erros
# Se houver "Geolocation permission denied", permita novamente
```

---

### Problema: Mapa não carrega

**Causa:** API Key do Google Maps não configurada

**Solução:**
1. Vá em "Gestão Administrativa → Configurações"
2. Cole sua API Key do Google Maps
3. Clique em "Salvar"
4. Recarregue a página de rastreamento

---

## 📊 Dados Esperados

**Primeira atualização:**
- Tempo: 30-60 segundos após permitir GPS
- Frequência: A cada 30 segundos
- Precisão: 10-50 metros (depende do GPS do celular)
- Bateria: Atualiza a cada 1 minuto

**Condição para aparecer Online:**
- Última atualização deve ser **< 5 minutos**
- Se passou mais de 5 minutos, status muda para Offline

---

## 🎯 Resultado Esperado

Após seguir este guia, você deve ter:

✅ Celular rastreando GPS automaticamente
✅ Card verde visível no app do técnico
✅ Dashboard mostrando equipe como 🟢 Online
✅ Localização atualizando a cada 30 segundos
✅ Mapa funcionando com marcador
✅ Chat P2P operacional

---

## 📝 Notas Importantes

1. **Mantenha a tela do celular ligada** durante o teste inicial (depois pode desligar)
2. **Conexão com internet é obrigatória** (WiFi ou dados móveis)
3. **GPS deve estar ativado** nas configurações do celular
4. **Consumo de bateria:** Moderado (devido ao GPS contínuo)
5. **Privacidade:** GPS só funciona quando técnico está logado

---

## 🚀 Próximos Passos

Após confirmar que funciona:

1. **Cadastre técnicos reais:**
   - Crie usuários com role "tecnico"
   - Vincule-os às equipes

2. **Distribua credenciais:**
   - Envie email/senha para cada técnico
   - Instrua-os a acessar via celular

3. **Monitore em tempo real:**
   - Use o dashboard para acompanhar todas as equipes
   - Use chat para comunicação instantânea

4. **Configure alertas** (futuro):
   - Alertas quando equipe sai de uma área
   - Alertas de bateria baixa
   - Relatórios de deslocamento

---

**Sistema pronto para uso em produção! 🎉📍🚀**
