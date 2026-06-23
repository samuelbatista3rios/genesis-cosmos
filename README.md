# 🌌 Genesis Cosmos — Simulador de Gênese Planetária

Um **simulador de sistemas estelares** onde você gera um sistema procedural e o
assiste **evoluir ao longo de bilhões de anos**: planetas se formam com física
plausível, atmosferas surgem, a **vida pode (ou não) emergir** em mundos
propícios, evolui de micróbios a civilizações, **oxigena a atmosfera**,
desenvolve **tecnologia** até o voo espacial e a **colonização** de outros
mundos — enquanto eventos cósmicos (impactos, supernovas, a morte da estrela)
reescrevem o destino do sistema.

```bash
npm install
npm run dev      # abre http://localhost:5180
```

## 🎮 Como jogar
- **✨ Novo sistema** — gera um sistema estelar aleatório.
- **Velocidade** (Lento → Turbo) — acelera o tempo: de mil a **1 bilhão de anos/segundo**.
  Use Turbo para atravessar as eras geológicas; desacelere para acompanhar civilizações.
- **Clique num planeta** — abre a ficha completa (órbita, física, atmosfera, vida, tecnologia).
- **Arraste / scroll** — orbita e dá zoom na câmera.
- Leia a **Crônica Cósmica** (canto inferior esquerdo): a história do sistema acontecendo.

## 🔬 O que é simulado (e com que ciência)

**Estrela** — classe espectral (O B A F G K M, com a distribuição real onde anãs M
dominam), massa, luminosidade (relação massa-luminosidade), temperatura, idade,
expectativa de vida e **zona habitável** calculada pelo fluxo estelar.

**Planetas** — distribuídos por uma progressão tipo Titius-Bode; cada um com massa,
raio (relação massa-raio), **gravidade**, densidade, velocidade de escape, rotação,
inclinação. A **temperatura** vem do equilíbrio radiativo + efeito estufa. A
**atmosfera** depende da capacidade de retenção (escape de Jeans) e do vulcanismo;
a composição (CO₂, N₂, CH₄, O₂…) e a pressão determinam o clima. Há água líquida,
magnetosfera, luas e recursos (minerais/energia).

**Habitabilidade** — índice 0–100 combinando temperatura, água líquida, pressão,
gravidade, proteção magnética e posição na zona habitável.

**Vida (tempo profundo)** — abiogênese probabilística em mundos propícios; estágios
**microbiana → complexa → inteligente → civilização**. A vida microbiana
**fotossintética oxigena a atmosfera** (Grande Oxigenação), resfriando o planeta e
habilitando a vida complexa — o mesmo feedback que ocorreu na Terra. Temperaturas
extremas, impactos e radiação podem causar **extinções**.

**Civilizações** — eras tecnológicas (Pré-histórica → Agrícola → Industrial →
Atômica → Informação → **Espacial** → **Interplanetária** → **Interestelar**),
escala de **Kardashev**, população logística, **colonização** de outros mundos do
sistema, **terraformagem**, e **colapsos** por superpopulação, escassez ou guerra.

**Eventos cósmicos** — impactos de asteroides (extinções em massa), supernovas
próximas, e a **evolução da estrela**: ao esgotar o combustível vira **Gigante
Vermelha** (a zona habitável migra para fora, calcinando mundos internos e
degelando externos) e depois **Anã Branca**.

## 🧱 Arquitetura

```
src/
  sim/                 # núcleo da simulação (TypeScript puro, sem DOM)
    rng.ts             # PRNG determinístico (sistemas reprodutíveis por seed)
    physics.ts         # fórmulas (luminosidade, zona habitável, temperatura, escape…)
    starSystem.ts      # geração procedural de estrela + planetas
    atmosphere.ts      # geração e efeito estufa das atmosferas
    habitability.ts    # classificação de tipo + índice de habitabilidade
    life.ts            # vida, evolução e oxigenação
    civilization.ts    # eras tecnológicas, expansão, colapsos
    events.ts          # impactos, supernovas, evolução estelar
    simulation.ts      # orquestrador (Cosmos) com passo de tempo adaptativo
  state/store.ts       # Zustand + loop de tempo
  render/              # cena 3D (R3F): estrela, órbitas, planetas, starfield
  ui/                  # dashboard, ficha do planeta, crônica, controles, legenda
```

O núcleo (`src/sim`) é **determinístico e livre de navegador** — a mesma seed
gera sempre o mesmo sistema, e ele poderia rodar num servidor para mundos
persistentes/compartilhados.

## 🚀 Ideias para evoluir (roadmap de produto)
- Galáxia com **múltiplos sistemas** e viagem interestelar entre eles.
- Shaders de planeta (nuvens, calotas polares, luzes de cidade no lado noturno).
- Painel de **linha do tempo** e gráficos (população, O₂, temperatura ao longo das eras).
- Modo "deus": semear vida, desviar asteroides, terraformar manualmente.
- Salvamento e compartilhamento de sistemas por seed.
