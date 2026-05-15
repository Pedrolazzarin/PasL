# ESL System — Plano Técnico de Desenvolvimento

## Visão Geral

Sistema de Etiquetas Digitais (ESL) para varejo. Substitui etiquetas de papel por displays e-ink gerenciados centralmente.

**Hardware definido:** ESP32 + Waveshare 2.9" e-ink + BLE  
**Gateway local:** Raspberry Pi (hub BLE da loja)  
**Bateria estimada:** ~1 ano por etiqueta

---

## Arquitetura Final

```
Web Dashboard (React + Vite)     → gerente: controle de preços, produtos, usuários
React Native App                 → operador: scanner, vinculação de etiquetas
          ↕                               ↕
          API REST + WebSocket (Fastify + Node.js + TypeScript)
                        ↕
                  PostgreSQL (multi-tenant)
                        ↕
              Hub Raspberry Pi (Wi-Fi ↔ BLE gateway)
                        ↕
              ESP32 + Display e-ink 2.9" (etiqueta física)
```

---

## Stack Tecnológica

| Camada | Tecnologia |
|---|---|
| Web Dashboard | React 18 + Vite + TypeScript + Tailwind CSS |
| App Mobile | React Native + Expo + TypeScript |
| Estado / Cache | TanStack Query (React Query) |
| Scanner | expo-camera + react-native-vision-camera |
| Backend | Node.js + Fastify + TypeScript |
| ORM | Prisma |
| Banco de dados | PostgreSQL 15 |
| Autenticação | JWT + bcrypt |
| Tempo real | Socket.io (WebSocket) |
| Importação | Multer + SheetJS + csv-parser |
| Hub (gateway) | Python 3 + bleak (BLE) + httpx (API) |
| Firmware | C++ (Arduino framework) + ESP32 BLE + GxEPD2 (e-ink) |
| Monorepo | pnpm workspaces |
| Deploy API | Railway.app |
| Deploy Web | Vercel |

---

## Estrutura de Pastas

```
esl-system/
├── packages/
│   ├── web/                        # Dashboard React
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   │   ├── Dashboard.tsx
│   │   │   │   ├── Produtos.tsx
│   │   │   │   ├── Etiquetas.tsx
│   │   │   │   ├── Importacao.tsx
│   │   │   │   ├── Historico.tsx
│   │   │   │   ├── Usuarios.tsx
│   │   │   │   └── Configuracoes.tsx
│   │   │   ├── hooks/
│   │   │   ├── services/
│   │   │   └── types/
│   │   └── vite.config.ts
│   │
│   ├── app/                        # React Native (Expo)
│   │   ├── src/
│   │   │   ├── screens/
│   │   │   │   ├── ScannerScreen.tsx
│   │   │   │   ├── VincularScreen.tsx
│   │   │   │   ├── ProdutosScreen.tsx
│   │   │   │   └── DashboardScreen.tsx
│   │   │   ├── hooks/
│   │   │   │   ├── useScanner.ts
│   │   │   │   └── useBLE.ts
│   │   │   └── services/
│   │   └── app.json
│   │
│   ├── api/                        # Backend Fastify
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   ├── services/
│   │   │   ├── repositories/
│   │   │   ├── routes/
│   │   │   ├── middlewares/
│   │   │   └── socket/
│   │   └── prisma/
│   │       ├── schema.prisma
│   │       └── migrations/
│   │
│   └── hub/                        # Raspberry Pi — BLE Gateway
│       ├── main.py
│       ├── ble_scanner.py
│       ├── api_client.py
│       ├── display_renderer.py
│       └── config.py
│
├── firmware/                       # ESP32
│   ├── src/
│   │   ├── main.cpp
│   │   ├── ble_handler.cpp
│   │   ├── display_handler.cpp
│   │   └── config.h
│   └── platformio.ini
│
├── package.json
└── pnpm-workspace.yaml
```

---

## Banco de Dados — Schema Completo

### Tabelas

- **empresas** — multi-tenant, cada empresa isolada
- **usuarios** — perfis: admin | operador | visualizador
- **lojas** — filiais de cada empresa
- **produtos** — cadastro com código de barras, preço, seção
- **etiquetas** — display físico com BLE address do ESP32
- **etiqueta_produto** — vínculo produto ↔ etiqueta
- **historico_precos** — auditoria completa de alterações
- **importacoes** — controle de uploads CSV/Excel

### Campo novo em relação ao documento original

`etiquetas.ble_address VARCHAR(17)` — endereço MAC BLE do ESP32 (ex: `AA:BB:CC:DD:EE:FF`), usado pelo hub para saber qual dispositivo atualizar.

---

## API — Endpoints

### Autenticação
| Método | Rota | Descrição |
|---|---|---|
| POST | /auth/login | Login, retorna JWT |
| POST | /auth/logout | Invalida token |
| GET | /auth/me | Dados do usuário autenticado |

### Produtos
| Método | Rota | Descrição |
|---|---|---|
| GET | /produtos | Listagem com busca e paginação |
| POST | /produtos | Criar produto |
| GET | /produtos/:id | Detalhe |
| PUT | /produtos/:id | Atualizar |
| DELETE | /produtos/:id | Remover |
| POST | /produtos/importar | Upload CSV/Excel |
| GET | /produtos/importar/:id | Status da importação |

### Etiquetas
| Método | Rota | Descrição |
|---|---|---|
| GET | /etiquetas | Listagem com status |
| POST | /etiquetas | Cadastrar nova etiqueta |
| GET | /etiquetas/:id | Detalhe |
| PUT | /etiquetas/:id | Atualizar |
| POST | /etiquetas/:id/desvincular | Remove vínculo |

### Operação
| Método | Rota | Descrição |
|---|---|---|
| POST | /vincular | Vincula etiqueta ↔ produto |
| POST | /preco | Atualiza preço + dispara BLE via hub |
| GET | /historico/:produto_id | Histórico de preços |
| GET | /dashboard | Métricas gerais |

### Lojas e Usuários
| Método | Rota | Descrição |
|---|---|---|
| GET | /lojas | Listar lojas |
| POST | /lojas | Criar loja |
| GET | /usuarios | Listar usuários (admin) |
| POST | /usuarios | Criar usuário (admin) |

### Hub (interno)
| Método | Rota | Descrição |
|---|---|---|
| GET | /hub/pendentes | Etiquetas com atualizações pendentes |
| POST | /hub/confirmar | Hub confirma entrega ao ESP32 |

---

## WebSocket — Eventos

| Evento | Direção | Payload |
|---|---|---|
| `price:updated` | Server → Clientes web/app | produto_id, novo_preco, etiqueta_ids |
| `label:linked` | Server → Clientes | etiqueta_id, produto_id |
| `label:unlinked` | Server → Clientes | etiqueta_id |
| `label:status` | Hub → Server | etiqueta_id, status (online/offline) |
| `hub:connected` | Hub → Server | loja_id, timestamp |

---

## Hub (Raspberry Pi) — Funcionamento

1. Conecta na API via WebSocket ao iniciar
2. Escuta evento `price:updated`
3. Busca as etiquetas afetadas (`/hub/pendentes`)
4. Conecta via BLE no ESP32 correspondente pelo `ble_address`
5. Envia payload com novo preço e dados do produto
6. Confirma entrega na API (`/hub/confirmar`)
7. API marca etiqueta como atualizada

**Fallback:** se ESP32 estiver fora de alcance, a atualização fica como `pendente` no banco e o hub tenta novamente a cada 30 segundos.

---

## Firmware ESP32 — Funcionamento

1. Inicializa display e-ink com último conteúdo salvo na flash
2. Entra em deep sleep (consumo mínimo de bateria)
3. Acorda ao receber pacote BLE do hub
4. Renderiza novo preço e informações no display
5. Confirma recebimento via BLE
6. Volta para deep sleep

**Dados exibidos na etiqueta:**
- Nome do produto
- Preço em destaque
- Código de barras (opcional)
- Seção / corredor
- Ícone de bateria

---

## Controle de Acesso por Perfil

| Permissão | Admin | Operador | Visualizador |
|---|---|---|---|
| Ver dashboard | S | S | S |
| Listar produtos e etiquetas | S | S | S |
| Atualizar preço | S | S | N |
| Cadastrar/editar produtos | S | S | N |
| Instalar etiquetas (scanner) | S | S | N |
| Importar CSV/Excel | S | S | N |
| Gerenciar usuários | S | N | N |
| Configurar empresa e lojas | S | N | N |
| Deletar produtos ou etiquetas | S | N | N |

---

## Sprints de Desenvolvimento

### Sprint 1 — Setup e Base (1 semana)
- [ ] Inicializar monorepo com pnpm workspaces
- [ ] Configurar TypeScript base
- [ ] Criar schema Prisma completo com todas as tabelas
- [ ] Rodar migrations iniciais
- [ ] Implementar autenticação JWT (login, logout, refresh token)
- [ ] Middleware de autenticação e multi-tenant
- [ ] Rate limiting no login
- [ ] Seeds de desenvolvimento (empresa, loja, usuário admin)

### Sprint 2 — CRUD e Importação (1 semana)
- [ ] Endpoints de produtos (CRUD completo)
- [ ] Endpoints de etiquetas (CRUD completo)
- [ ] Importação de CSV com validação
- [ ] Importação de Excel (.xlsx) com validação
- [ ] Processamento assíncrono de importação
- [ ] Tela web: Produtos
- [ ] Tela web: Etiquetas
- [ ] Tela web: Importação com drag-and-drop e progresso

### Sprint 3 — App Mobile e Scanner (1.5 semanas)
- [ ] Setup Expo + React Native
- [ ] Tela de login no app
- [ ] Scanner de QR Code via câmera
- [ ] Scanner de código de barras via câmera
- [ ] Fluxo completo de vinculação (QR → barcode → confirmar)
- [ ] Preview do display e-ink antes de confirmar
- [ ] Contador de vinculações feitas na sessão
- [ ] Tela de produtos no app (consulta e edição de preço)

### Sprint 4 — Tempo Real e Hub BLE (1.5 semanas)
- [ ] WebSocket no backend (Socket.io)
- [ ] Evento price:updated ao alterar preço
- [ ] Tela web: Dashboard com métricas em tempo real
- [ ] Tela web: Histórico de preços
- [ ] Tela web: Usuários (admin)
- [ ] Tela web: Configurações
- [ ] Hub Raspberry Pi: conexão WebSocket com API
- [ ] Hub: comunicação BLE com ESP32
- [ ] Hub: fila de atualizações pendentes com retry
- [ ] Endpoint /hub/pendentes e /hub/confirmar

### Sprint 5 — Firmware e Integração Final (1.5 semanas)
- [ ] Firmware ESP32: inicialização do display e-ink
- [ ] Firmware ESP32: deep sleep + wake on BLE
- [ ] Firmware ESP32: renderização de preço e nome do produto
- [ ] Firmware ESP32: confirmação de recebimento via BLE
- [ ] Firmware ESP32: exibição de nível de bateria
- [ ] Teste de integração completo (web → API → hub → ESP32)
- [ ] Teste de multi-tenant (empresa A vs empresa B)
- [ ] Teste de scanner em 3 celulares diferentes
- [ ] Ajustes de UX baseados em testes reais
- [ ] Deploy: API no Railway, Web no Vercel
- [ ] Documentação de setup do hub e firmware

---

## Critérios de Sucesso do MVP

| # | Critério | Como testar |
|---|---|---|
| 1 | Cadastro manual de produto funciona | Criar 5 produtos e verificar no banco |
| 2 | Importação de CSV com 500 linhas sem erro | Upload de planilha de teste |
| 3 | Scanner lê QR Code em menos de 2 segundos | Testar em 3 celulares |
| 4 | Scanner lê código de barras em menos de 2 segundos | Testar com produtos reais |
| 5 | Vinculação etiqueta ↔ produto end-to-end | Completar fluxo completo |
| 6 | Atualização de preço registra histórico | Alterar 3x e verificar |
| 7 | Preço atualiza no ESP32 via BLE em menos de 5 segundos | Teste com hardware real |
| 8 | Hub reenvia automaticamente se ESP32 não responde | Simular ESP32 fora de alcance |
| 9 | 10 etiquetas instaladas em menos de 3 minutos | Cronometrar com operador |
| 10 | Multi-tenant: empresa A não vê dados da empresa B | Testar com 2 contas |
| 11 | App funciona no Android e iOS | Testar Chrome Android + Safari iOS |
| 12 | Bateria ESP32 durar estimativa de 1 ano | Medir consumo em deep sleep |

---

## Variáveis de Ambiente (API)

```env
DATABASE_URL=postgresql://user:pass@host:5432/esl_db
JWT_SECRET=chave_aleatoria_longa_e_secreta
JWT_EXPIRES_IN=8h
REFRESH_TOKEN_EXPIRES_IN=30d
BCRYPT_ROUNDS=12
PORT=3000
NODE_ENV=production
FRONTEND_URL=https://app.suasistema.com.br
MAX_IMPORT_ROWS=10000
```

## Variáveis de Ambiente (Hub)

```env
API_URL=https://api.suasistema.com.br
HUB_TOKEN=token_do_hub_gerado_na_api
LOJA_ID=uuid_da_loja
BLE_SCAN_INTERVAL=30
```

---

## Protocolo BLE — Hub ↔ ESP32

### UUIDs definidos

```
Service UUID:          6E400001-B5A3-F393-E0A9-E50E24DCCA9E
Characteristic WRITE:  6E400002-B5A3-F393-E0A9-E50E24DCCA9E  (hub → ESP32)
Characteristic NOTIFY: 6E400003-B5A3-F393-E0A9-E50E24DCCA9E  (ESP32 → hub, confirmação)
```

### Payload (JSON via BLE WRITE)

```json
{
  "cmd": "update",
  "etiqueta_id": "uuid",
  "produto": {
    "nome": "Arroz Tio João 5kg",
    "preco": 22.90,
    "codigo_barras": "7891000100103",
    "secao": "Cereais",
    "unidade": "5kg"
  }
}
```

### Confirmação (ESP32 → hub via NOTIFY)

```json
{ "status": "ok", "etiqueta_id": "uuid" }
{ "status": "erro", "etiqueta_id": "uuid", "msg": "display_fail" }
```

### Layout do display e-ink 2.9" (296x128px)

```
┌─────────────────────────────┐
│ Arroz Tio João 5kg          │  ← nome (fonte média)
│                             │
│        R$ 22,90             │  ← preço (fonte grande, destaque)
│                             │
│ Cereais         5kg    🔋   │  ← seção, unidade, bateria
│ ▌▌▌▌▌▌▌▌▌▌▌▌▌▌▌▌▌▌▌▌▌▌▌   │  ← código de barras
└─────────────────────────────┘
```

---

## Decisões Técnicas Registradas

| Decisão | Motivo |
|---|---|
| React Native (Expo) ao invés de PWA | Melhor acesso à câmera, especialmente no iOS Safari |
| BLE ao invés de Wi-Fi nas etiquetas | Consumo de bateria muito menor (~1 ano vs semanas) |
| Hub Raspberry Pi na loja | BLE tem alcance ~30m — hub centraliza comunicação sem depender do operador |
| ESP32 com deep sleep | Etiqueta só acorda ao receber BLE — economia máxima de bateria |
| Waveshare 2.9" e-ink | Display não consome energia para manter a imagem — bateria só gasta na atualização |
| Fila de pendentes no banco | Se ESP32 estiver fora de alcance, hub reprocessa sem perder atualizações |
| pnpm workspaces | Monorepo simples, sem duplicação de dependências entre os pacotes |

---

*Documento criado em: Maio 2026*  
*Status: Em desenvolvimento — Sprint 1 não iniciado*
