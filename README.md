# Instagram Clone - React Native + Expo + Firebase

Aplicativo móvel completo clone do Instagram com todas as funcionalidades, incluindo um jogo da velha multiplayer integrado.

## Tecnologias

- **Frontend:** React Native + Expo (SDK 55)
- **Backend:** Firebase (Auth, Firestore, Realtime Database, Storage)
- **State Management:** Redux Toolkit + Redux Persist
- **Navegação:** React Navigation (Bottom Tabs + Stack)
- **UI:** React Native Paper + Expo Vector Icons
- **Animações:** React Native Reanimated + Gesture Handler

## Funcionalidades

### Instagram
- Login / Cadastro com email e senha
- Feed infinito com posts (fotos, vídeos, carrossel)
- Stories (criar, visualizar, swipe, 24h de expiração)
- Reels (assistir, curtir, comentar)
- Explore (pesquisa de usuários, grid de posts)
- Perfil completo (foto, bio, posts, seguidores/seguindo, editar)
- Curtidas, comentários, salvos, compartilhamento
- Direct Messages (chat em tempo real com texto, foto, vídeo, voz)
- Notificações (likes, comentários, follows, DMs)
- Câmera integrada (fotos, vídeos)
- Postagem com legendas, localização, tags e privacidade
- Modo escuro/claro automático
- Sistema de presença online/offline em tempo real

### Jogo da Velha (Tic-Tac-Toe)
- Modo multiplayer em tempo real (matchmaking automático)
- Modo vs IA (dificuldade fácil, média, difícil com algoritmo Minimax)
- Ranking global em tempo real (top 100)
- Sistema de pontuação: +10 vitória, -5 derrota, +3 empate
- Histórico de partidas e estatísticas pessoais
- Chat durante matchmaking
- Animações suaves no tabuleiro

## Pré-requisitos

- Node.js 18+ (recomendado 22.x)
- npm ou yarn
- Expo CLI (`npm install -g expo-cli`)
- EAS CLI (`npm install -g eas-cli`) - para builds
- Conta no Firebase (https://console.firebase.google.com)
- Expo Go no celular (para testes) ou emulador Android/iOS

## Configuração do Firebase

### 1. Criar projeto Firebase

1. Acesse https://console.firebase.google.com
2. Clique em "Adicionar projeto"
3. Dê um nome ao projeto (ex: `instagram-clone`)
4. Desative o Google Analytics (opcional)
5. Clique em "Criar projeto"

### 2. Configurar Authentication

1. No menu lateral, clique em **Authentication** > **Sign-in method**
2. Ative o provedor **Email/Senha**
3. (Opcional) Ative **Google**, **Apple** e **Facebook**

### 3. Configurar Cloud Firestore

1. No menu lateral, clique em **Firestore Database**
2. Clique em **Criar banco de dados**
3. Selecione **Modo de produção**
4. Escolha a região mais próxima
5. Após criar, vá em **Regras** e cole o conteúdo do arquivo `firestore.rules`

### 4. Configurar Realtime Database

1. No menu lateral, clique em **Realtime Database**
2. Clique em **Criar banco de dados**
3. Selecione a região mais próxima
4. Após criar, vá em **Regras** e cole o conteúdo do arquivo `database.rules.json`

### 5. Configurar Storage

1. No menu lateral, clique em **Storage**
2. Clique em **Começar**
3. Selecione **Modo de produção**
4. Escolha a região mais próxima
5. Nas regras do Storage, cole:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth != null
                   && request.resource.size < 50 * 1024 * 1024;
    }
  }
}
```

### 6. Obter credenciais do Firebase

1. Na página inicial do Firebase, clique no ícone da **Web** (</>) para adicionar um app web
2. Dê um nome ao app (ex: `instagram-clone-web`)
3. Copie o objeto `firebaseConfig`
4. Edite o arquivo `src/firebase/config.js` e substitua os valores:

```javascript
const firebaseConfig = {
  apiKey: "SUA_API_KEY",
  authDomain: "SEU_PROJETO.firebaseapp.com",
  projectId: "SEU_PROJETO",
  storageBucket: "SEU_PROJETO.appspot.com",
  messagingSenderId: "SEU_SENDER_ID",
  appId: "SEU_APP_ID",
  databaseURL: "https://SEU_PROJETO-default-rtdb.firebaseio.com",
};
```

## Instalação e Execução

### 1. Clonar o repositório

```bash
git clone <url-do-repositorio>
cd instagram-clone
```

### 2. Instalar dependências

```bash
npm install
```

### 3. Configurar Firebase

Edite `src/firebase/config.js` com suas credenciais (veja seção acima).

### 4. Executar o app

```bash
# Iniciar o servidor de desenvolvimento
npx expo start

# Para Android
npx expo start --android

# Para iOS
npx expo start --ios

# Para Web
npx expo start --web
```

### 5. Testar no celular

1. Instale o app **Expo Go** no seu celular
2. Escaneie o QR code que aparece no terminal
3. O app será carregado no seu celular

## Build para Produção

### APK Android

```bash
# Instalar EAS CLI
npm install -g eas-cli

# Login no Expo
eas login

# Build APK (preview)
eas build --platform android --profile preview

# Build AAB (produção - Google Play)
eas build --platform android --profile production
```

### IPA iOS

```bash
# Build iOS (requer conta Apple Developer)
eas build --platform ios --profile production
```

## Estrutura do Projeto

```
instagram-clone/
├── App.js                          # Entrada principal
├── app.json                        # Configuração Expo
├── eas.json                        # Configuração EAS Build
├── firestore.rules                 # Regras de segurança Firestore
├── database.rules.json             # Regras Realtime Database
├── src/
│   ├── firebase/
│   │   ├── config.js               # Configuração Firebase
│   │   └── presence.js             # Sistema de presença online
│   ├── store/
│   │   ├── index.js                # Configuração Redux + Persist
│   │   └── slices/
│   │       ├── authSlice.js        # Autenticação
│   │       ├── feedSlice.js        # Feed de posts
│   │       ├── storiesSlice.js     # Stories
│   │       ├── reelsSlice.js       # Reels
│   │       ├── chatSlice.js        # Direct Messages
│   │       ├── notificationsSlice.js # Notificações
│   │       ├── gameSlice.js        # Jogo da Velha
│   │       └── uiSlice.js          # Tema e UI
│   ├── navigation/
│   │   └── AppNavigator.js         # Navegação (Tabs + Stacks)
│   ├── screens/
│   │   ├── auth/                   # Login, Cadastro
│   │   ├── feed/                   # Feed, Comentários
│   │   ├── stories/                # Criar Story, Visualizar
│   │   ├── explore/                # Explorar, Pesquisa
│   │   ├── reels/                  # Reels
│   │   ├── profile/                # Perfil, Editar, Configurações
│   │   ├── messages/               # DMs, Chat
│   │   ├── camera/                 # Criar Post
│   │   ├── notifications/          # Notificações
│   │   └── game/                   # Jogo da Velha
│   ├── components/
│   │   └── common/
│   │       └── Avatar.js           # Componente Avatar reutilizável
│   ├── constants/
│   │   └── theme.js                # Cores, espaçamentos, tamanhos
│   ├── hooks/
│   │   └── useTheme.js             # Hook de tema
│   └── utils/
│       └── helpers.js              # Funções utilitárias + IA do jogo
└── assets/                         # Ícones e imagens
```

## Sistema de Pontuação do Jogo

| Resultado | Pontos |
|-----------|--------|
| Vitória   | +10    |
| Derrota   | -5     |
| Empate    | +3     |

O ranking é atualizado em tempo real via Firebase Firestore, mostrando os top 100 jogadores globais.

## Licença

MIT
