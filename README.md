# AppTorneos — Torneos de Yu-Gi-Oh! 🏆

**PWA offline** para organizar torneos locales de Yu-Gi-Oh! con la estructura de un **Regional de Konami**: sistema suizo, Top Cut con seeding oficial, desempates (OMW%, OOMW%, Game Points) y reglas actualizadas (sin empates, Doble Derrota por tiempo, victoria 2-0 y 2-1 con el mismo puntaje).

[**🚀 Demo en vivo**](https://app-torneos.vercel.app) · [**Repositorio**](https://github.com/OscarRaXo/AppTorneos)

---

## ✨ Características

- **100 % offline**: toda la información se guarda en IndexedDB del navegador. Sin backend, sin login, sin conexión requerida.
- **Instalable como app (PWA)**: Service Worker con precacheo automático, manifest completo e iconos para Android, iOS y escritorio.
- **Sistema suizo**:
  - Ronda 1 sorteada al azar con algoritmo Fisher-Yates (incluido el bye si hay jugadores impares).
  - Rondas 2+ generadas por grupos de puntaje, con prevención de revanchas y flotación (*float*) cuando no hay pareja válida.
- **Desempates oficiales de Konami**:
  - **OMW%** (Oponents' Match-Win Percentage)
  - **OOMW%** (Oponents' Oponents' Match-Win Percentage)
  - **Game Points** (juegos individuales ganados)
- **Reglas actuales de Konami (Política de Torneos 2.5)**:
  - Sin empates en Matches.
  - **Doble Derrota (Double Loss)** si se agota el tiempo.
  - Ganar 2-0 o 2-1 otorga los mismos **3 puntos**.
- **Top Cut con seeding estándar**: 1 vs 8, 4 vs 5, 2 vs 7, 3 vs 6 (soporta Top 4, Top 8 y Top 16).
- **Gestión de drops y byes**:
  - Los jugadores en *drop* salen de futuros emparejamientos, pero siguen contando para el OMW/OOMW de sus rivales anteriores.
  - El *bye* otorga victoria 2-0 (3 pts) y no cuenta como oponente para desempates.
- **Borrado en cascada transaccional**: al borrar un torneo se eliminan en una única transacción sus jugadores, rondas y matches.
- **Interfaz cuidada**: tema oscuro con acento dorado, tokens de diseño con Tailwind v4, animaciones CSS (aparición de jugadores, transición de rondas, glow del campeón, confeti al finalizar) y soporte para `prefers-reduced-motion`.

## 🛠️ Stack técnico

| Capa | Tecnología |
|---|---|
| Lenguaje | **TypeScript** (estricto) |
| UI | **React 19** + **React Router DOM** |
| Build | **Vite 8** |
| Estilos | **Tailwind CSS v4** (tokens con `@theme`) |
| Persistencia local | **Dexie.js** (IndexedDB) + **dexie-react-hooks** (`useLiveQuery`) |
| PWA | **vite-plugin-pwa** + **@vite-pwa/assets-generator** |
| Testing | **Vitest** (25 pruebas unitarias) |
| Linting | **Oxlint** |
| Control de versiones | **Git + GitHub** |
| Despliegue | **Vercel** |

## 🧠 Decisiones de diseño

### ¿Por qué PWA y no app nativa o web con backend?
El caso de uso real es un organizador local con su laptop/tablet en la tienda. Una PWA permite instalarla en cualquier dispositivo, compartirla con un simple enlace y usarla sin internet, evitando tiendas de apps y servidores innecesarios.

### ¿Por qué IndexedDB y no `localStorage`?
`localStorage` es síncrono y tiene límites pequeños (~5 MB). IndexedDB es asíncrono, soporta muchos más datos y ofrece índices reales. **Dexie** simplifica la API y permite transacciones atómicas como el borrado en cascada.

### ¿Por qué los standings no se guardan en la base de datos?
Se recalculan a partir de `players + matches` cada vez que la UI los necesita. Con torneos locales (<200 jugadores) es instantáneo y elimina por completo los bugs de desincronización: la única fuente de verdad son los resultados de los matches.

### ¿Por qué separar `generateFirstRoundPairings` de `generateSwissPairings`?
Porque resuelven problemas distintos: la ronda 1 es un sorteo aleatorio (`shuffle` Fisher-Yates); las rondas 2+ dependen de los standings actuales, evitan revanchas y gestionan el bye al peor clasificado sin bye previo. Mantenerlas puras y separadas hace que sean fáciles de testear.

### ¿Por qué lógica pura + tests unitarios?
Los algoritmos de negocio (`standings.ts`, `swiss.ts`, `topcut.ts`) no dependen de React ni de Dexie. Eso permite probarlos con Vitest en milisegundos y garantizar que el comportamiento coincide con el reglamento oficial.

## 🧪 Tests

```bash
npm test