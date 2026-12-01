# Especificação Funcional e Técnica — App do Aluno (Pré-Projeto)

> Documento de referência técnica extraído fielmente da implementação atual do sistema **GL PRO FIT** para replicação e adaptação no pré-projeto do **App do Aluno**, cobrindo exatamente o conteúdo, campos, escalas, fórmulas, filtros, fluxos e modelos de dados de:
> 1. **Aba Bem-Estar** (`BemEstarTab` e submódulos)
> 2. **Analisar Avaliações Físicas** (`AvaliacoesHubView` — modo análise e painéis setoriais)
> 3. **Treino do Dia — Modo Aluno** (`TreinosTab` em modo aluno + `TreinoDoDiaView`)

---

## 1. Aba "Bem-Estar"

No sistema principal (`TopNav.tsx` e `BemEstarTab.tsx`), o módulo **Bem-Estar** é dividido em **4 sub-abas** (`BemEstarSubTab`):
1. **Check-in** (`checkin`) — Formulário diário de prontidão, fadiga, dor e fisiologia + Mapa Anatômico de Dor
2. **Análise** (`analise`) — Painel científico com filtros múltiplos, ACWR/Strain/Monotonia/Recovery, 20 gráficos temporais e Laudo por IA
3. **Matriz do Elenco** (`elenco_hooper`) — Tabela de prontidão por grupos/categorias e semáforo *(voltada originalmente à gestão de elenco/treinador)*
4. **Ciclo Menstrual** (`ciclo_menstrual`) — 4 fases hormonais e resumo dos dados menstruais do último check-in

*(Observação técnica: também existe o componente auxiliar `ProntidaoView.tsx` na pasta `bem_estar/` para visualização resumida do último check-in com botão de WhatsApp e card de conduta recomendada, embora no roteamento principal de `BemEstarTab.tsx` as 4 sub-abas ativas sejam as listadas acima.)*

---

### 1.1 Sub-aba "Check-in" (`CheckinFormView.tsx`)

#### Bloco 1: Identificação e Período
| Campo | Tipo / Opções | Valor Padrão | Regras |
| :--- | :--- | :--- | :--- |
| **Aluno(a)** | Select (no app do aluno, fixo no usuário logado) | Primeiro aluno / logado | Vincula `studentId` e `studentName` |
| **Data da Sessão** | `date` (`YYYY-MM-DD`) | Data atual | Obrigatório |
| **Período do Treino** | Botões: `Manhã` (`manha`), `Tarde` (`tarde`), `Noite` (`noite`) | `manha` | Seleção única |
| **Duração do Treino (Minutos)** | `number` (`min: 10`, `max: 240`) | `60` | Obrigatório; usado no cálculo da Carga Foster (`PSE × Duração`) |

#### Bloco 2: Questionário de Prontidão & Fadiga (Protocolo Escala 0 a 10)
Todos os marcadores utilizam sliders `0` a `10`:

1. **Qualidade do Sono** (`sleepQuality`, padrão `8`)
   - Rótulos: `0: Péssimo / Insônia` | `5: Regular` | `10: Excelente / Reparador`
   - Subcampos numéricos:
     - **Horas Dormidas** (`sleepHours`): `2` a `14`, passo `0.5` (padrão `7.5`)
     - **Despertares** (`sleepDisruptions`): `0` a `10` (padrão `1`)
2. **PSE — Percepção Subjetiva de Esforço / Fadiga** (`pse`, padrão `3`)
   - Rótulos: `0: Totalmente descansado` | `5: Moderado` | `10: Exaustão extrema`
3. **EVA — Dor Muscular Tardia / Incômodo** (`eva`, padrão `2`)
   - Rótulos: `0: Nenhuma dor` | `5: Desconforto moderado` | `10: Dor incapacitante`
   - Botão integrado: **"Editar no mapa (Mapear dor)"** / **"Editar no mapa"**, que abre o modal sobreposto do **Mapa Anatômico de Dor** e lista os pontos mapeados com tag `EVA {nota}`, nome da região, tipo da dor e botão de remoção.
4. **Nível de Estresse Mental** (`stressLevel`, padrão `3`)
   - Rótulos: `0: Muito Calmo / Relaxado` | `5: Neutro` | `10: Extremamente Estressado`
5. **Estado de Humor / Disposição** (`moodState`, padrão `8`)
   - Rótulos: `0: Muito Desmotivado` | `5: Normal` | `10: Máxima Motivação`
6. **PSR — Percepção Subjetiva de Recuperação** (`psr`, padrão `8`)
   - Rótulos: `0: Nada Recuperado` | `5: Recuperação Parcial` | `10: Totalmente Recuperado`

#### Bloco 2.1: Mapa Anatômico de Dor (`AnatomicalMannequin.tsx` + Modal Secundário)
- **Alternância de Vista:** `Vista Anterior (Frente)` e `Vista Posterior (Costas)`.
- **Filtro de Categoria:** `Todos`, `Músculos` (`musculo`), `Articulações` (`articulacao`).
- **Silhueta SVG interativa** com pontos clicáveis posicionados percentualmente (`top`, `left`):
  - **Vista Anterior (32 pontos):**
    - Cabeça & Mandíbula; Pescoço / Cervical Anterior;
    - Ombro D/E (Glenoumeral); Deltoide Anterior D/E; Bíceps Braquial D/E; Cotovelo D/E; Antebraço / Flexores D/E; Punho & Mão D/E;
    - Peitoral Maior D/E; Reto Abdominal Superior; Oblíquo Externo D/E; Reto Abdominal Inferior;
    - Quadril D/E (Coxofemoral); Virilha & Adutores (Púbis); Quadríceps D/E (Reto Femoral); Joelho D/E & Patela; Tibial Anterior D/E / Canela; Tornozelo D/E & Pé.
  - **Vista Posterior (26 pontos):**
    - Nuca & Suboccipital; Trapézio Superior D/E;
    - Deltoide Posterior D/E; Manguito Rotador D/E (Infraespinhal); Tríceps Braquial D/E; Cotovelo D/E (Olécrano);
    - Dorsal Médio & Romboides; Grande Dorsal D/E; Coluna Lombar / Paravertebrais; Articulação Sacroilíaca;
    - Glúteo Máximo & Médio D/E; Posterior Coxa D/E (Isquiotibiais); Joelho Posterior D/E (Fossa Poplítea); Panturrilha D/E (Gastrocnêmio & Sóleo); Tendão de Aquiles D/E & Tornozelo.
- **Legenda visual dos pontos no boneco:**
  - Não marcado: Músculo (índigo claro) | Articulação (azul celeste)
  - Marcado EVA `0–3`: Verde (`emerald-500`)
  - Marcado EVA `4–6`: Âmbar (`amber-500`) — "Dor Moderada"
  - Marcado EVA `7–10`: Vermelho pulsante (`rose-600 animate-pulse`) — "Dor Aguda"
- **Modal Secundário ao clicar em uma região:**
  - **Intensidade da Dor (EVA):** slider `0` a `10` (padrão `4`)
  - **Tipo de Dor (`painType`):**
    - `muscular`: Muscular (Fadiga / Queimação)
    - `articular`: Articular (Pressão / Desconforto na Articulação)
    - `tendinea`: Tendínea (Pontada / Tendinite)
    - `neural`: Neural (Formigamento / Irradiação)
    - `trauma`: Trauma / Pancada direta
  - **Descrição Adicional (`notes`):** texto livre.
  - **Regra automática:** se a nota do ponto mapeado for maior que a `eva` geral do formulário, atualiza `eva` automaticamente. Se o formulário for salvo com `eva > 3` e nenhum ponto mapeado, cria automaticamente o ponto `'Geral / Relatado em Check-in'`.

#### Bloco 3: Controle Fisiológico (Hidratação & Potência Neuromuscular)
1. **Peso Corporal (Perda Hídrica):**
   - `Peso Pré-Treino (kg)` (step `0.1`, padrão `75.0`) e `Peso Pós-Treino (kg)` (step `0.1`, padrão `74.3`)
   - Cálculo em tempo real:
     - `weightDeltaKg = Number((weightPre - weightPost).toFixed(2))`
     - `dehydrationPercent = weightPre > 0 ? Number(((weightDeltaKg / weightPre) * 100).toFixed(1)) : 0`
     - Regra visual: badge vermelho se `dehydrationPercent > 2%`, verde caso contrário ("Uma perda hídrica acima de 2% do peso corporal sinaliza desidratação e risco de queda de rendimento").
2. **Salto Vertical CMJ (Fadiga Neuromuscular):**
   - `CMJ Pré-Treino (cm)` (step `0.1`, padrão `38.5`) e `CMJ Pós-Treino (cm)` (step `0.1`, padrão `37.2`)
   - Cálculo em tempo real:
     - `cmjDeltaCm = Number((jumpCmjPost - jumpCmjPre).toFixed(1))`
     - `cmjFatiguePercent = jumpCmjPre > 0 ? Number(((cmjDeltaCm / jumpCmjPre) * 100).toFixed(1)) : 0`
     - Regra visual: badge vermelho se `cmjFatiguePercent < -8%`, verde caso contrário ("Quedas superiores a 8-10% no salto CMJ pós-treino indicam fadiga do sistema nervoso central").
3. **Consumo Hídrico Diário (Litros)** (`hydrationLiters`, step `0.1`, padrão `3.0`).
4. **Observações do Atleta / Feedback** (`notes`, texto livre).

#### Cálculos Automáticos na Submissão do Check-in
- **Índice de Hooper Adaptado (`0` a `40`):**
  ```ts
  hooperIndex = Math.max(0, 10 - sleepQuality) + pse + eva + stressLevel
  ```
- **Score de Prontidão (`readinessScore`, `10` a `100%`):**
  ```ts
  readinessScore = Math.max(10, Math.min(100, Math.round(100 - (hooperIndex / 40) * 80 + (psr * 2))))
  ```
- **Semáforo de Status (`readinessStatus`):**
  - `readinessScore >= 75` → `'otimo'` (🟢 Prontidão Alta / Carga Liberada)
  - `readinessScore >= 55` → `'moderado'` (🟡 Atenção / Redução Preventiva de Volume -15%)
  - `readinessScore < 55` → `'alerta'` (🔴 Alerta de Sobrecarga / Sessão Regenerativa, `coachAlertSent: true`)

---

### 1.2 Sub-aba "Análise" (`AnaliseView.tsx`)

#### Controles do Cabeçalho e Alerta Crítico
- Botões: **Configurar Níveis Críticos** (limiares salvos em `localStorage`: `glfit_critical_monotony` padrão `2.0`, faixa `1.2–3.0` passo `0.05`; `glfit_critical_strain` padrão `6000` AU, faixa `3000–10000` AU passo `250`), **+ Novo Check-in**, **Imprimir Relatório**.
- **Banner "Alerta crítico de sobrecarga"**: exibido quando alunos excedem os limiares configurados, com botão **Ver Alunos** abrindo modal detalhado.

#### Filtros Múltiplos
1. **Filtrar Alunos:** dropdown multi-seleção com busca, "Selecionar Todos", "Apenas em Alerta" e badge `CRÍTICO`. *(No App do Aluno, filtrado diretamente para o próprio aluno.)*
2. **Período do Treino:** dropdown multi-seleção (`Manhã`, `Tarde`, `Noite`).
3. **Intervalo de Data:** botões rápidos `7 Dias` (`7d`), `14 Dias` (`14d`), `28 Dias (Mês)` (`28d`), `Histórico Total` (`todos`), e **Selecionar Início & Fim (Calendário)** (`customStartDate` e `customEndDate`).

#### Cards de Análise Rápida (8 mini-cards do último check-in filtrado)
- Prontidão (`%` + badge `otimo`/`moderado`/`alerta`)
- Sono (`0-10` + horas dormidas)
- PSE (`0-10` Fadiga)
- EVA (`0-10` Dor Muscular)
- Estresse Mental (`0-10`)
- PSR Recovery (`0-10`)
- Carga da Sessão (`pse × trainingDurationMinutes` em AU + duração)
- CMJ / Peso (delta cm do salto e perda hídrica em kg)
- Ação: **Encaminhar no WhatsApp** (modal com preview formatado e envio via `api.whatsapp.com`).

#### 4 Cards Científicos Consolidados
| Indicador | Fórmula Implementada | Faixas / Classificação |
| :--- | :--- | :--- |
| **Índice ACWR** | `acuteWorkload` (média dos últimos 7 check-ins) `/ chronicWorkload` (`Math.max(100, meanDailyLoad * 0.95)`) | `< 0.8`: `subtreinamento` • `0.8–1.3`: `otimo` (Sweet Spot) • `1.31–1.5`: `atencao` • `> 1.5`: `perigo` |
| **Strain (Estresse Acumulado)** | `Math.round(totalLoad * monotony)` (AU) | Crítico se `>= criticalStrainThreshold` (padrão `6.000 AU`) |
| **Índice de Monotonia** | `Number((meanDailyLoad / stdDev).toFixed(2))` | `< 1.5`: Excelente Ondulação • `>= 1.5`: Moderado • `>= criticalMonotonyThreshold` (padrão `2.0`): Crítico |
| **Índice de Recovery** | Média de `psr` nos check-ins filtrados (`0–10`) | Barra proporcional de `0` a `10` |

#### Os 20 Gráficos Temporais Individuais (`IndividualMetricChart.tsx`)
Filtro por botões **Todos os Gráficos (20)** e **Filtrar Gráficos** (dropdown com busca e checkboxes). Exibe 2 gráficos por linha no desktop ou tela cheia ao clicar em ampliar (`Maximize2` / `Minimize2`). Suporta modo linha (SVG com gradiente, faixas `idealZone` verde e `dangerZone` vermelha tracejadas, e tooltip no hover) ou barra, além de balão flutuante com **Recomendação do Indicador** (`clinicalNotes`).

Lista exata dos 20 gráficos (`CHART_METADATA_LIST`):
1. `prontidao` — Prontidão Diária (%) `[Bem-Estar]` — Ideal: `≥ 80%`, Perigo: `< 60%`
2. `sono` — Qualidade do Sono (0-10) `[Bem-Estar]` — Ideal: `7–10`, Perigo: `0–4`
3. `sono_horas` — Horas Dormidas por Noite (h) `[Bem-Estar]` — Ideal: `7.5–10h`, Perigo: `4–6h`
4. `despertares` — Despertares Noturnos (qtd) `[Bem-Estar]` — Ideal: `0–1`, Perigo: `3–6` *(inverso)*
5. `pse` — PSE Fadiga da Sessão (0-10) `[Treino]` — Ideal: `2–5`, Perigo: `8–10` *(inverso)*
6. `eva` — EVA Dor Muscular Tardia (0-10) `[Dor & Lesão]` — Ideal: `0–3`, Perigo: `6–10` *(inverso)*
7. `estresse` — Estresse Mental & Cognitivo (0-10) `[Bem-Estar]` — Ideal: `0–3`, Perigo: `7–10` *(inverso)*
8. `humor` — Humor & Disposição (0-10) `[Bem-Estar]` — Ideal: `7–10`, Perigo: `0–4`
9. `psr` — PSR Recuperação Subjetiva (0-10) `[Recuperação]` — Ideal: `7–10`, Perigo: `0–4`
10. `carga` — Carga Foster da Sessão (UA) `[Carga]` — Ideal: `250–600 UA`, Perigo: `750–1200 UA`
11. `duracao` — Duração do Treino (min) `[Treino]` — Ideal: `45–75 min`, Perigo: `90–120 min`
12. `hooper` — Índice Hooper Consolidado (pts) `[Recuperação]` — Ideal: `4–14`, Perigo: `22–35` *(inverso)*
13. `salto_cmj` — Salto CMJ - Pliometria (cm) `[Performance]` — Ideal: `38–50 cm`, Perigo: `20–32 cm`
14. `peso` — Balanço Hídrico / Perda de Peso (kg) `[Fisiologia]` — Ideal: `0–0.8 kg`, Perigo: `1.5–3.0 kg` *(inverso)*
15. `peso_atual` — Peso Corporal da Sessão (kg) `[Fisiologia]`
16. `hidratacao` — Hidratação Diária Ingerida (L) `[Fisiologia]` — Ideal: `2.5–5.0 L`, Perigo: `0–1.5 L`
17. `pontos_dor` — Pontos de Dor no Mapa Anatômico (regiões) `[Dor & Lesão]` — Ideal: `0–1`, Perigo: `3–8` *(inverso)*
18. `acwr` — Razão ACWR (Agudo:Crônico) `[Carga Científica]` — Ideal: `0.8–1.3`, Perigo: `1.5–2.2`
19. `strain` — Strain (Estresse Acumulado AU) `[Carga Científica]` — Ideal: `2000–4500 AU`, Perigo: `6000–10000 AU` *(inverso)*
20. `monotonia` — Índice de Monotonia (Foster) `[Carga Científica]` — Ideal: `0.8–1.5`, Perigo: `2.0–3.5` *(inverso)*

#### Relatório da IA (`AnaliseAiReportCard.tsx` + `analiseAiService.ts`)
- Gera análise sob demanda via `POST /api/ai/analise-report` (com fallback determinístico local caso o endpoint não responda) focada exclusivamente nos gráficos marcados no filtro:
  - **Score de Prontidão dos Dados** (`0–100`) + selo (`otimo`, `moderado`, `alerta`, `critico`)
  - **Parecer Técnico do Fisiologista** (`executiveSummary`)
  - **Diagnóstico Específico por Indicador** (`diagnostics`: tendência `positivo`/`neutro`/`alerta`, diagnóstico, interpretação clínica e ação sugerida)
  - **Principais Constatações da Amostra** (`keyFindings`) & **Riscos Fisiológicos** (`criticalRisks`)
  - **Plano de Ação Recomendado** (`actionPlan`: prioridade `alta`/`media`/`baixa`, prazo, resultado esperado)
  - **Simulação Preditiva de Decisão (7 a 14 dias)**: *Se a Recomendação for Aplicada* vs *Se Nenhuma Mudança for Feita*
  - Ações: **Regerar Análise / Atualizar com Gráficos Atuais**, **Copiar**, **WhatsApp**.

---

### 1.3 Sub-aba "Matriz do Elenco" (`elenco_hooper`)

- **Grupos pré-configurados (`glfit_elenco_groups`):** *Elenco de Competição (Principal)*, *Categoria Sub-20 (Competição)*, *Categoria Sub-17 (Base)*, *Atletas de Alta Performance*, *Grupo Personal & VIP*, *Turma da Manhã*, com modal de criação/edição/exclusão e vinculação de atletas.
- **Filtros:** Grupo/Categoria, Status (`Todos`, `🟢 Ótimo`, `🟡 Moderado`, `🔴 Alerta`) e Busca por nome do atleta.
- **4 Cards KPI:** Atletas no Grupo, Prontidão Média (`%`), Aptos / Ótimo, Atenção & Alerta.
- **Tabela (10 colunas):** Atleta/Aluno, Grupo/Categoria, Período, Sono, PSE Fadiga, EVA Dor, PSR Recuperação, Prontidão (`%`), Status, Ação (`Ver Análise`).

### 1.4 Sub-aba "Ciclo Menstrual" (`ciclo_menstrual`)

- **4 Cards de Fases Hormonais & Periodização:**
  1. **Fase Folicular (`Dias 1-13`):** *Alta Tolerância à Força* — Estrogênio em alta; cargas pesadas, hipertrofia e alta intensidade.
  2. **Fase Ovulatória (`Dias 14-16`):** *Pico de Força & Atenção Articular* — Maior força neuromuscular; atenção à frouxidão ligamentar nos joelhos.
  3. **Fase Lútea (`Dias 17-28`):** *Progesterona & Fadiga Térmica* — Temperatura corporal e fadiga aumentadas; reforçar hidratação e volume moderado.
  4. **Menstruação (`Dias 1-5`):** *Conforto & Regulação* — Ajustar intensidade ao bem-estar e alívio de cólicas pélvicas.
- **Bloco de Status Atual do Aluno:** exibe `cyclePhase`, `flowVolume` (`leve` | `moderado` | `intenso`) e `symptoms` do último check-in com `menstrualData`.

---

## 2. Aba "Analisar Avaliações Físicas"

Dentro do módulo **Avaliações Físicas** (`AvaliacoesFisicasTab.tsx` → `AvaliacoesHubView.tsx`), a funcionalidade **"Analisar Avaliações Físicas"** corresponde ao modo `viewMode === 'analyze_view'` (acionado pelo card/botão **Analisar Avaliações** no Painel Geral).

Os registros são lidos de `localStorage` por aluno (`glprofit_assessment_sessions_${student.id}`), seguindo o modelo `PhysicalAssessmentData`.

### 2.1 Tela 1: Seleção Pré-Análise (`!isAnalysisExecuted`)
Dividida em **3 cards principais**:

1. **Card 1 — 1. Selecionar Aluno** *(no App do Aluno, fixo no perfil autenticado)*:
   - Seletor do aluno + perfil resumido (Avatar com inicial, Nome, selo `PAR-Q+ Apto`, Matrícula, Gênero, Plano e E-mail).
   - 2 caixas de destaque: **Total de Avaliações** e **Data da Última Avaliação**.
2. **Card 2 — 2. Selecionar Avaliações para Análise**:
   - Lista cronológica com checkboxes das avaliações salvas do aluno (data formatada `DD/MM/YYYY`, badge `Mais Recente`, `protocolName`, `weightKg` e `% gordura`).
   - Botões rápidos: `Marcar Todas (N)` e `Limpar`.
   - Indicador automático de modo:
     - `1 avaliação marcada` → **Análise Individual**
     - `2+ avaliações marcadas` → **Comparativo Evolutivo Automático**
3. **Card 3 — 3. Ações da Avaliação**:
   - **Analisar (`N selecionada(s)`):** entra na Tela Central de Análise (`isAnalysisExecuted = true`). Se nada estiver marcado, seleciona automaticamente a avaliação mais recente.
   - **Gerar PDF:** abre modal de emissão de laudo oficial (`showPdfModal`), permitindo escolher quais dos 10 módulos exportar (`Anamnese & PAR-Q`, `Dobras Cutâneas`, `Bioimpedância Tetrapolar`, `Perimetria Corporal`, `Fotos & Avaliação Postural`, `Testes Funcionais & FMS`, `Testes de Força & 1RM`, `Testes de Campo`, `Testes de Salto Vertical`, `Testes Personalizados`) e imprimir ou compartilhar resumo via WhatsApp.
   - **Enviar WhatsApp:** dispara mensagem formatada com o resumo cineantropométrico (`Peso`, `% Gordura`, `Massa Magra`, `Classificação Geral`).

---

### 2.2 Tela 2: Tela Central de Análise (`isAnalysisExecuted === true`)

#### Barra Superior
- Botão `← Alterar Seleção` (retorna aos cards de seleção sem sair do módulo)
- Título: `{Nome do Aluno} • Central de Análise de Avaliações`
- Subtítulo com período (`data inicial ➔ data final`) e matrícula
- Ações: `Gerar PDF`, `Enviar WhatsApp`, `Fechar`

#### Filtro por Setores de Análise + Busca Rápida
- Campo de busca textual (`metricSearchQuery`) por nome ou categoria da métrica.
- **8 Setores (`METRIC_CATEGORIES`)** exibidos como abas/pills coloridas com contador de métricas:

| ID do Setor | Rótulo na UI | Qtd Métricas | Painel Setorial Especializado (`SectorAnalysisGraphics` / `PhotosSectorViewer`) |
| :--- | :--- | :---: | :--- |
| `todas` | Todos os Setores | 48 | Exibe diretamente o grid completo dos 48 cards de gráfico evolutivo |
| `Composição corporal` | Composição corporal | 18 | `ComposicaoSectorGraphics`: 6 KPIs (Peso Total, IMC, % Gordura, Massa Magra, Massa Gorda, TMB) + Bioimpedância (Água L/%, Gordura Visceral, Massa Muscular Esquelética, Massa Óssea, Ângulo de Fase, Idade Metabólica, Densidade) + Adipometria Clínica 9 Dobras (Peitoral, Axilar Média, Tríceps, Subescapular, Bíceps, Abdominal, Supra-ilíaca, Coxa Medial, Panturrilha + Somatório Σ) + Perimetria & Simetria Bilateral (Tórax, Cintura, Abdômen, Quadril, RCQ/Risco OMS, Braço D/E, Coxa D/E, Assimetria < 1.0 cm) |
| `fotos` | fotos | 5 | `PhotosSectorViewer`: Comparativo **Avaliação Inicial vs. Mais Recente**, seletor de 4 ângulos (`Anterior`, `Posterior`, `Lateral Direita`, `Lateral Esquerda`) e botão toggle **Grade de Alinhamento Ativa** (SVG sobreposto com Fio de Prumo vertical, linha Bi-acromial, Bi-ilíaca e Patelar) |
| `Anamnese` | Anamnese | 6 | `AnamneseSectorGraphics`: Triagem Cardiovascular & PAR-Q+ (`Aprovado 7/7`, aptidão física, lesões/limitações, medicamentos contínuos, nível de atividade) + 6 cards de Hábitos de Vida (Sono Diário vs meta 8h, Hidratação vs meta 3.5L, Estresse 1-10, Dor EVA 0-10, Adesão ao Treino %, Energia/Disposição 0-10) |
| `testes funcionais` | testes funcionais | 6 | `FuncionalSectorGraphics`: Score Geral FMS (`/21 pts` e classificação Gray Cook), Flexibilidade Banco de Wells (`cm` e classificação ACSM) + Breakdown `0–3` de 6 padrões motores (Agachamento Profundo, Passo sobre Barreira, Afundo em Linha, Mobilidade de Ombro, Elevação Perna Reta, Estabilidade Tronco) |
| `testes de força e salto` | testes de força e salto | 10 | `ForcaSaltoSectorGraphics`: 1RM Estimado Brzycki (Supino Reto, Agachamento, Leg Press 45°, Lev. Terra + Dinamometria Jamar kgf + Zonas de Prescrição 95% Força Neural, 85% Hipertrofia, 75% Metabólica) + Pliometria Bosco (Salto CMJ cm/ms, Squat Jump SJ, Índice Elástico IE %, Drop Jump RSI & tempo de contato, Potência Sayers W e W/kg, Salto Unipodal D/E e Assimetria % `< 10%`) |
| `testes de campo` | testes de campo | 7 | `CampoSectorGraphics`: 4 cards — Yo-Yo IR1 (distância m, voltas, VMA km/h, VO2máx), Teste RAST 6 Sprints (Potência Pico W e W/kg, Mín, Média, Fadiga %), Teste T Agilidade (tempo seg, Volta 1, Volta 2, classificação), Cooper 12min & 1 Milha (distância m, pace min/km, tempo 1 milha, VO2máx) |
| `testes personalizados` | testes personalizados | 5 | `PersonalizadosSectorGraphics`: Cards dos protocolos customizados da academia (ex.: Suspensão no Kimono/Barra, Pull-ups Unbroken CrossFit, Tiro de 30m Lançado, Prancha Isométrica Abdominal, Flexões de Braço 1 min) |

#### Os 48 Cards de Evolução por Métrica Individual (`MetricLineChartCard` + `METRICS_CONFIG`)
Cada card exibe:
- Badge colorido da categoria + badge **Meta: `{targetGoal} {unit}`** (calculada automaticamente em `getStudentObjectives` conforme gênero e composição ideal)
- Mini resumo numérico em 3 colunas: **Inicial**, **Atual** e **Variação (Δ)** (verde se `isProgressing` conforme `desiredDirection`: `'lower'` ou `'higher'`, vermelho caso contrário)
- Gráfico SVG interativo:
  - Área sombreada e linha contínua ligando todas as avaliações selecionadas
  - **Linha base horizontal tracejada âmbar** representando o objetivo cadastrado (`Meta: X`)
  - Pontos interativos com valor fixo acima do nó, data abaixo e tooltip flutuante ao passar o cursor
- Rodapé com status do objetivo: **`✓ Objetivo Alcançado!`** ou **`Faltam X para a meta`**.

**Lista completa das 48 métricas configuradas em `METRICS_CONFIG`:**
- **Composição corporal (18):** Peso Corporal Total (`kg`), % Gordura Corporal (`%`), Massa Magra (`kg`), Massa Gorda (`kg`), IMC (`kg/m²`), TMB (`kcal`), Água Corporal Total (`L`), Gordura Visceral (`Nível`), Soma de 9 Dobras Σ (`mm`), Dobra Abdominal (`mm`), Dobra Coxa Medial (`mm`), Dobra Tríceps (`mm`), Circunferência da Cintura (`cm`), Circunferência Abdominal (`cm`), Circunferência do Quadril (`cm`), Relação Cintura-Quadril RCQ, Braço Direito Contraído (`cm`), Coxa Direita Medial (`cm`).
- **fotos (5):** Índice de Simetria Postural (`%`), Alinhamento dos Ombros (`%`), Alinhamento Pélvico / Quadril (`%`), Alinhamento Cervical / Cabeça (`%`), Desvio Escapular Lateral (`°`).
- **Anamnese (6):** Nível de Dor / Desconforto EVA (`pts`), Horas de Sono por Noite (`h`), Nível de Estresse Percebido (`pts`), Ingestão Hídrica Diária (`L`), Adesão ao Treino Prescrito (`%`), Nível de Disposição & Energia (`pts`).
- **testes funcionais (6):** Score Total FMS (`pts`), Flexibilidade Banco de Wells (`cm`), Agachamento Profundo FMS (`pts`), Passo sobre a Barreira FMS (`pts`), Mobilidade de Ombro FMS (`pts`), Estabilidade de Tronco FMS (`pts`).
- **testes de força e salto (10):** Supino Reto 1RM (`kg`), Agachamento Livre 1RM (`kg`), Levantamento Terra 1RM (`kg`), Leg Press 45° 1RM (`kg`), Dinamometria Jamar Direita (`kgf`), Salto Vertical CMJ (`cm`), Squat Jump SJ (`cm`), Potência Sayers CMJ (`W`), Drop Jump Índice RSI, Assimetria Salto Unipodal (`%`).
- **testes de campo (7):** VO2máx Yo-Yo IR1 (`ml/kg/min`), Distância Yo-Yo IR1 (`m`), Potência Pico RAST (`W`), Índice de Fadiga RAST (`%`), Teste T Agilidade (`s`), Teste de Cooper 12min (`m`), VO2máx Cooper Estimado (`ml/kg/min`).
- **testes personalizados (5):** Suspensão no Kimono / Barra (`s`), Pull-ups Unbroken CrossFit (`reps`), Tiro de 30m Lançado Velocidade (`s`), Prancha Isométrica Abdominal (`s`), Flexões de Braço 1 min (`reps`).

---

## 3. Aba "Treino do Dia (Modo Aluno)"

### 3.1 Regras de Isolamento no Modo Aluno (`TopNav.tsx` + `TreinosTab.tsx` + `TreinoDoDiaView.tsx`)
- Quando `isStudentRole(currentUser?.role)` é verdadeiro:
  - Na barra de navegação (`TopNav.tsx`), o aluno visualiza apenas **Meu Perfil** (`inicio`), **Treino do Dia** (`treino`, sem sub-abas) e **Agenda** (`agenda`, com `Calendário` e `Grade de Turmas`).
  - Em `TreinosTab.tsx`, o aluno é correspondido em `students` via `registeredUserId === currentUser.id` ou `email`, e seus treinos em `workouts` são filtrados por `studentUserId`, `studentId`, `studentEmail` ou `studentName`.
  - Renderiza exclusivamente `<TreinoDoDiaView isStudentMode={true} ... />`, ocultando todas as sub-abas administrativas/técnicas (Plano de Treino, Prescrição, Catálogo de Exercícios, Modelos & Templates, Controle de Carga & 1RM).
  - Dentro de `TreinoDoDiaView.tsx` com `isStudentMode = true`:
    - Fallbacks de dados de exemplo (`INITIAL_STUDENTS`, `INITIAL_WORKOUTS`) são **desativados** (zero dados fictícios).
    - O botão **"Trocar / Selecionar Aluno"** do banner superior, o botão **"Selecionar Aluno Agora"** e o modal de lista de alunos ficam **ocultos**.
    - **Estado Vazio (sem ficha ativa):** card centralizado com ícone de haltere e a mensagem: *"Nenhuma Ficha de Treino Ativa no Momento — Você ainda não possui um treino prescrito para hoje. Solicite ao seu professor ou à academia o cadastro da sua ficha de Treino do Dia."*

### 3.2 Estrutura Visual e Interativa Quando Há Ficha Ativa

#### A. Banner Superior de Contexto e Divisões
- Card em gradiente (`from-blue-900 via-indigo-900 to-slate-900`):
  - Selo **`Treino do Dia`** + Selo **`Aluno: {activeWorkout.studentName}`**
  - Título da ficha (`activeWorkout.title`)
  - Subtítulo: **`Objetivo: {activeWorkout.objective} • Nível: {activeWorkout.level}`**
  - **Seletor de Divisões (`Divisão:`):** barra de botões para cada `split` (ex.: `Treino A`, `Treino B`, `Treino C`) exibindo o nome da divisão e o badge de contagem `{split.exercises.length} ex`. Trocar a divisão reseta o aviso de treino concluído da tela.

#### B. Coluna Esquerda (7/12 colunas) — Executor de Exercícios e Séries
- Cabeçalho: `Exercícios do {activeSplit.name}` e contador `{N} exercícios prescritos`.
- **Card de cada Exercício (`ExerciseItem`):**
  - Número sequencial (`1, 2, ...`)
  - Nome do exercício (`ex.name`) + badge de Grupo Muscular (`ex.muscleGroup`) + badge opcional do Método (`ex.method`, exibido quando diferente de `'Tradicional'`, ex.: Drop-set, Bi-set, Rest-Pause)
  - Linha de prescrição: `{ex.sets} séries • {ex.reps} reps • Carga: {exerciseLoads[ex.id] || ex.weightKg || '--'} kg • Descanso: {ex.restSec}s`
  - Caixa opcional **`Dica do Treinador:`** (`ex.notes`)
  - Botão de informação (`Info`, tooltip *"Ver detalhes de biomecânica"*) no canto superior direito do card, que atualiza o **Card Lateral de Guia Biomecânico**.
  - **Checklist Interativo de Séries & Carga:**
    - Botões numerados `1` até `ex.sets`: clicar em qualquer número marca as séries de `1` até aquele índice (em verde com ícone check) **e dispara automaticamente o cronômetro de descanso** com `ex.restSec || 60`.
    - Campo numérico de carga realizada (`kg`) por exercício (`exerciseLoads[ex.id]`), com placeholder `{ex.weightKg || 'Carga'} kg`.
    - Botão de ação rápida **`+ Feita`** (ou **`Concluído`** quando `setsDone >= ex.sets`): incrementa `+1` série concluída (ou reinicia para `0` se já estiver concluído) e dispara o cronômetro ao marcar uma série.
    - Quando todas as séries do exercício são concluídas (`setsDone >= ex.sets`), o card inteiro recebe destaque verde (`border-emerald-300 bg-emerald-50/40`).
- **Botão Final:** **`Concluir Treino de Hoje`**
  - Ativa `isWorkoutCompleted = true`, toca o beep sonoro via Web Audio API e exibe card de confirmação: *"Parabéns! Treino Finalizado com Sucesso! Os registros de carga e as repetições realizadas foram registradas para a ficha de {studentName}."*.

#### C. Coluna Direita (5/12 colunas) — Cronômetro de Descanso & Guia Biomecânico
1. **Card `Cronômetro de Descanso`:**
   - Indicador circular SVG com arco animado (`stroke-dashoffset` proporcional ao tempo restante).
   - Display digital `MM:SS` + rótulo de estado (`Descansando...` ou `Pausado`).
   - Controles: botão **`Iniciar` / `Pausar`** e botão **`Reiniciar`** (`Reset`).
   - Presets rápidos de tempo: **`30s`**, **`45s`**, **`60s`**, **`90s`**, **`120s`**.
   - **Alerta Sonoro Automático:** ao atingir `0:00` (e também ao concluir o treino), gera um bipe senoidal de `880 Hz` (`0.4s`) usando `AudioContext` (Web Audio API), sem dependência de arquivos externos de áudio.
2. **Card `Guia Biomecânico` / `Dica de Performance`:**
   - **Quando um exercício está selecionado (ícone `Info`):** exibe badge do grupo muscular, nome do exercício, **Equipamento** (`ex.equipment || 'Livre'`), **Cadência recomendada** (`ex.cadence || '2-0-2-0'`), caixa destacada com `ex.notes` e botão `Fechar`.
   - **Estado padrão (nenhum selecionado):** card escuro `Dica de Performance` explicando o princípio da sobrecarga progressiva e registro de cargas por série.

---

## 4. Interfaces de Dados de Referência (`src/types.ts`)

Para alinhamento direto de API/Firestore entre o sistema principal e o App do Aluno:

```ts
export type CheckinPeriod = 'manha' | 'tarde' | 'noite';

export interface PainPoint {
  id: string;
  region: string;
  bodySide: 'anterior' | 'posterior';
  painScale: number; // 0 a 10 EVA
  painType: 'muscular' | 'articular' | 'tendinea' | 'neural' | 'trauma';
  category?: 'musculo' | 'articulacao';
  notes?: string;
}

export interface WellnessCheckin {
  id: string;
  studentId: string;
  studentName: string;
  date: string;
  period: CheckinPeriod;
  time?: string;
  sleepQuality: number; // 0 a 10
  sleepHours: number;
  sleepDisruptions?: number;
  pse: number; // 0 a 10
  eva: number; // 0 a 10
  stressLevel: number; // 0 a 10
  moodState: number; // 0 a 10
  psr: number; // 0 a 10
  trainingDurationMinutes?: number;
  weightPre?: number;
  weightPost?: number;
  jumpCmjPre?: number;
  jumpCmjPost?: number;
  hooperIndex: number; // 0 a 40
  readinessScore: number; // 0 a 100%
  readinessStatus: 'otimo' | 'moderado' | 'alerta';
  painPoints: PainPoint[];
  menstrualData?: {
    isApplicable: boolean;
    cyclePhase?: 'folicular' | 'ovulatoria' | 'lutea' | 'menstrual';
    symptoms?: string[];
    flowVolume?: 'leve' | 'moderado' | 'intenso';
  };
  hydrationLiters?: number;
  notes?: string;
  coachAlertSent?: boolean;
}

export interface ExerciseItem {
  id: string;
  name: string;
  muscleGroup: string;
  sets: number;
  reps: string;
  weightKg?: number;
  restSec: number;
  notes?: string;
  equipment?: string;
  cadence?: string;
  method?: string;
  videoUrl?: string;
  photoUrl?: string;
  targetMuscles?: string[];
  completed?: boolean;
}

export interface WorkoutSplit {
  id?: string;
  name: string;
  dayOfWeek?: string;
  exercises: ExerciseItem[];
}

export interface WorkoutPlan {
  id: string;
  studentId: string;
  studentName: string;
  studentUserId?: string;
  studentEmail?: string;
  companyId?: string;
  empresaId?: string;
  title: string;
  objective: string;
  level: 'Iniciante' | 'Intermediário' | 'Avançado';
  instructor: string;
  startDate: string;
  validUntil: string;
  splits: WorkoutSplit[];
  notes?: string;
  frequency?: string;
}
```
