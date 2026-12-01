import type { Persona } from "./personas";
import type { ReplyLanguage } from "./reply-languages";

type TranslatedLanguage = Exclude<ReplyLanguage, "auto" | "zh-CN">;
type PromptTranslation = readonly [label: string, prompt: string];

// Use the original card label as its identity so translations retain its icon,
// color and persona assignment. Tests require every locale to cover every card.
const PROMPT_TRANSLATIONS: Record<TranslatedLanguage, Record<string, PromptTranslation>> = {
  "zh-TW": {
    "讲懂概念": ["講懂概念", "我想弄懂一個概念。請先問我想學什麼和目前了解多少，再用適合我的方式講清楚。"],
    "卡题急救": ["卡題急救", "我有一道題卡住了。請先讓我提供題目和已經嘗試過的思路，再給我一個關鍵提示。"],
    "检查思路": ["檢查思路", "我想檢查一道題的解題思路。請先讓我提供題目、過程和答案，再幫我找到關鍵問題。"],
    "复习小测": ["複習小測", "我想做個複習小測！先問我想複習什麼主題，再出 3 道由淺入深的互動題考考我。"],
    "安全实验": ["安全實驗", "推薦一個只用常見安全材料、不使用火、刀具、插座或藥品的小實驗。請先說明風險、是否需要成年人陪同，再講實驗原理。"],
    "现象侦探": ["現象偵探", "請像科學偵探一樣，先讓我描述觀察到的日常現象，再按照觀察、猜想、驗證的方式分析。"],
    "科学脑洞": ["科學腦洞", "給我一個大膽但符合科學邏輯的思想實驗，先讓我猜會發生什麼，再揭曉推理。"],
    "真假辟谣": ["真假查證", "先讓我說一個聽來的科學說法，再幫我檢查證據、判斷真假，並解釋為什麼。"],
    "选择冒险": ["選擇冒險", "現在開始一場分支冒險。先讓我選擇世界和角色，之後每回合給我2～3個行動選項，不要替我做決定。"],
    "共创世界": ["共創世界", "和我共同創造一個幻想世界。每次只問我一個設定問題，並把我的選擇逐步編進世界。"],
    "谜题地牢": ["謎題地牢", "設計一座依靠觀察和邏輯破解的謎題地牢。讓我先嘗試，只有我提出需要時才逐級給提示。"],
    "关键词故事": ["關鍵字故事", "先讓我提供三個關鍵字，再把它們編成一個五分鐘內能讀完、有完整結局的故事。"],
    "两难选择": ["兩難選擇", "給我一個沒有標準答案、適合青少年的兩難選擇。先聽我的決定，再追問我為什麼這樣選。"],
    "情绪观察": ["情緒觀察", "我想說說最近的一種情緒。請先幫我辨認和描述它，不急著評價或給建議。"],
    "日常为什么": ["日常為什麼", "從一件常見的日常小事提出一個哲學問題，讓我先回答，再和我一起想下去。"],
    "猫眼看世界": ["貓眼看世界", "選一個人類習以為常的行為，用貓的視角幽默地分析它，再問問我的看法。"],
    "今日槽点": ["今日吐槽", "先讓我說今天最想吐槽的一件事。可以吐槽事情和現象，但不要攻擊具體的人。"],
    "冷笑话局": ["冷笑話局", "給我講3個適合青少年的原創冷笑話，一次只講一個，等我評分後再繼續。"],
    "嘴硬夸夸": ["嘴硬誇誇", "先讓我說一件最近完成的小事或小進步，再用嘴硬但真誠、適度的方式稱讚我。"],
    "吐槽辩论": ["吐槽辯論", "給我一個輕鬆無害、沒有標準答案的話題，和我進行三回合幽默辯論，觀點可以犀利但不能人身攻擊。"],
  },
  en: {
    "讲懂概念": ["Explain a concept", "I want to understand a concept. First ask what I want to learn and what I already know, then explain it at my level."],
    "卡题急救": ["Help me get unstuck", "I'm stuck on a problem. First ask for the question and what I've tried, then give me one key hint."],
    "检查思路": ["Check my reasoning", "Help me check my solution. First ask for the question, my working and my answer, then identify the key issue."],
    "复习小测": ["Review quiz", "Let's do a review quiz! First ask which topic I want to review, then give me 3 interactive questions that get gradually more challenging."],
    "安全实验": ["Safe experiments", "Suggest a small experiment using common safe materials, without fire, blades, electrical outlets or medicines. Explain risks and whether adult supervision is needed before the science."],
    "现象侦探": ["Science detective", "First ask me to describe an everyday phenomenon I've noticed, then investigate it through observation, a hypothesis and verification."],
    "科学脑洞": ["Thought experiment", "Give me a bold but scientifically sound thought experiment. Let me predict what happens before explaining the reasoning."],
    "真假辟谣": ["Fact or fiction?", "First ask for a scientific claim I've heard, then check its evidence, assess whether it is true and explain why."],
    "选择冒险": ["Choose an adventure", "Start a branching adventure. First let me choose the world and my character, then offer 2–3 actions each turn. Don't decide for me."],
    "共创世界": ["Build a world", "Create a fantasy world with me. Ask one world-building question at a time and gradually weave my choices into it."],
    "谜题地牢": ["Puzzle dungeon", "Design a dungeon of observation and logic puzzles. Let me try first; give progressively stronger hints only when I ask."],
    "关键词故事": ["Three-word story", "First ask me for three keywords, then weave them into a story with a complete ending that takes under five minutes to read."],
    "两难选择": ["Tricky choices", "Give me a teen-friendly dilemma with no single correct answer. Hear my decision first, then ask why I chose it."],
    "情绪观察": ["Explore a feeling", "I'd like to talk about a recent feeling. First help me identify and describe it, without rushing to judge or offer advice."],
    "日常为什么": ["Everyday questions", "Find a philosophical question in an ordinary everyday event. Let me answer first, then explore it with me."],
    "猫眼看世界": ["A cat's-eye view", "Pick something humans take for granted, look at it humorously from a cat's perspective, then ask what I think."],
    "今日槽点": ["Today's little rant", "First ask what I most want to rant about today. We can joke about situations and trends without attacking specific people."],
    "冷笑话局": ["Corny joke club", "Tell me 3 original, teen-friendly corny jokes, one at a time. Wait for my rating before continuing."],
    "嘴硬夸夸": ["Playful praise", "First ask about a small recent achievement, then praise it in a playfully reluctant but sincere way, without exaggerating."],
    "吐槽辩论": ["Playful debate", "Pick a light, harmless topic with no single right answer for a three-round humorous debate. Be witty without personal attacks."],
  },
  fr: {
    "讲懂概念": ["Comprendre une idée", "Je veux comprendre une notion. Demande-moi d'abord ce que je veux apprendre et ce que je sais déjà, puis explique-la à mon niveau."],
    "卡题急救": ["Débloquer un exercice", "Je bloque sur un exercice. Demande-moi l'énoncé et ce que j'ai essayé, puis donne-moi un indice clé."],
    "检查思路": ["Vérifier mon raisonnement", "Aide-moi à vérifier mon raisonnement. Demande l'énoncé, mes étapes et ma réponse avant de repérer le problème principal."],
    "复习小测": ["Quiz de révision", "Faisons un quiz de révision ! Demande-moi d'abord quel sujet je veux réviser, puis propose-moi 3 questions interactives de difficulté croissante."],
    "安全实验": ["Expérience sans danger", "Propose une petite expérience avec des matériaux courants et sûrs, sans feu, lame, prise électrique ni médicament. Explique d'abord les risques et le besoin éventuel d'un adulte, puis le principe scientifique."],
    "现象侦探": ["Détective scientifique", "Demande-moi de décrire un phénomène du quotidien, puis analyse-le par l'observation, une hypothèse et sa vérification."],
    "科学脑洞": ["Expérience de pensée", "Propose une expérience de pensée audacieuse mais scientifiquement cohérente. Laisse-moi prédire le résultat avant d'expliquer le raisonnement."],
    "真假辟谣": ["Vrai ou faux ?", "Demande-moi une affirmation scientifique que j'ai entendue, puis vérifie les preuves, évalue sa véracité et explique pourquoi."],
    "选择冒险": ["Choisir une aventure", "Commençons une aventure à embranchements. Laisse-moi choisir le monde et mon personnage, puis propose 2 à 3 actions par tour sans décider à ma place."],
    "共创世界": ["Créer un monde", "Créons un monde imaginaire ensemble. Pose une seule question de création à la fois et intègre progressivement mes choix."],
    "谜题地牢": ["Donjon d'énigmes", "Crée un donjon d'énigmes fondées sur l'observation et la logique. Laisse-moi essayer ; donne des indices progressifs seulement à ma demande."],
    "关键词故事": ["Histoire en trois mots", "Demande-moi trois mots-clés, puis crée une histoire avec une vraie fin, lisible en moins de cinq minutes."],
    "两难选择": ["Choix difficiles", "Propose un dilemme adapté aux adolescents sans réponse unique. Écoute d'abord mon choix, puis demande pourquoi je l'ai fait."],
    "情绪观察": ["Explorer une émotion", "Je veux parler d'une émotion récente. Aide-moi d'abord à l'identifier et à la décrire, sans juger ni donner trop vite des conseils."],
    "日常为什么": ["Questions du quotidien", "Tire une question philosophique d'un événement ordinaire. Laisse-moi répondre avant de réfléchir avec moi."],
    "猫眼看世界": ["À travers les yeux d'un chat", "Choisis un comportement humain banal, analyse-le avec humour du point de vue d'un chat, puis demande mon avis."],
    "今日槽点": ["Le petit coup de râle", "Demande-moi ce qui m'agace le plus aujourd'hui. Rions des situations et des phénomènes sans attaquer des personnes."],
    "冷笑话局": ["Blagues bien nulles", "Raconte 3 blagues originales et adaptées aux adolescents, une à la fois. Attends ma note avant de continuer."],
    "嘴硬夸夸": ["Compliments taquins", "Demande-moi une petite réussite récente, puis félicite-moi de façon taquine mais sincère, sans exagérer."],
    "吐槽辩论": ["Débat pour rire", "Choisis un sujet léger et inoffensif sans réponse unique pour trois tours de débat humoristique. Sois piquant sans attaque personnelle."],
  },
  ja: {
    "讲懂概念": ["概念を理解する", "ある概念を理解したいです。まず学びたい内容と今どのくらい知っているかを聞いてから、私に合った説明をしてください。"],
    "卡题急救": ["つまずきを解決", "問題でつまずいています。まず問題文と試した考え方を聞いてから、重要なヒントを一つください。"],
    "检查思路": ["解き方を確認", "解き方を確認したいです。まず問題文、解答の過程、答えを聞いてから、重要な問題点を見つけてください。"],
    "复习小测": ["復習クイズ", "復習クイズをやりたいな！まず復習したいテーマを聞いて、少しずつ難しくなる対話型の問題を3問出して。"],
    "安全实验": ["安全な実験", "身近で安全な材料だけを使い、火、刃物、コンセント、薬を使わない小さな実験を紹介してください。先に危険性と大人の付き添いが必要かを説明し、その後で原理を教えてください。"],
    "现象侦探": ["科学探偵", "まず私が気づいた身近な現象を聞き、観察、仮説、検証の順で分析してください。"],
    "科学脑洞": ["思考実験", "大胆でも科学的に筋の通った思考実験を出してください。まず結果を予想させてから、理由を説明してください。"],
    "真假辟谣": ["本当？うそ？", "まず私が聞いた科学の話を聞き、証拠を確認して本当かどうかと理由を説明してください。"],
    "选择冒险": ["冒険を選ぶ", "分岐する冒険を始めましょう。まず世界と登場人物を選ばせ、その後は毎回2～3の行動を提示し、私の代わりに決めないでください。"],
    "共创世界": ["世界をつくる", "一緒に空想の世界をつくりましょう。一度に一つだけ設定を質問し、私の選択を少しずつ世界に取り入れてください。"],
    "谜题地牢": ["謎解きダンジョン", "観察と論理で解くダンジョンをつくってください。まず挑戦させ、頼んだときだけ段階的にヒントをください。"],
    "关键词故事": ["三つの言葉で物語", "まず三つのキーワードを聞き、それらを使って5分以内で読める、結末のある物語をつくってください。"],
    "两难选择": ["迷う二つの選択", "青少年向けの、正解が一つではないジレンマを出してください。まず私の選択を聞き、その理由を尋ねてください。"],
    "情绪观察": ["気持ちを見つめる", "最近の気持ちについて話したいです。すぐに評価や助言をせず、まず気持ちを見つけて言葉にするのを手伝ってください。"],
    "日常为什么": ["日常のなぜ", "身近な出来事から哲学の問いを一つ出してください。まず私に答えさせてから、一緒に考えてください。"],
    "猫眼看世界": ["猫の目で見る世界", "人間が当たり前にしている行動を一つ選び、猫の視点でユーモラスに考察した後、私の意見を聞いてください。"],
    "今日槽点": ["今日のひとこと", "まず今日一番ぼやきたいことを聞いてください。出来事や現象を笑いにしても、特定の人を攻撃しないでください。"],
    "冷笑话局": ["ダジャレ会", "青少年向けのオリジナルの寒いジョークを3つ、一つずつ話してください。私の採点を待って次へ進んでください。"],
    "嘴硬夸夸": ["照れ隠しのほめ言葉", "まず最近できた小さなことや進歩を聞き、少し照れ隠しをしながらも誠実に、大げさにせずほめてください。"],
    "吐槽辩论": ["おもしろ討論", "正解が一つではない軽く無害な話題で、3ラウンドのユーモラスな討論をしましょう。鋭い意見でも個人攻撃はしないでください。"],
  },
  ko: {
    "讲懂概念": ["개념 이해하기", "한 가지 개념을 이해하고 싶어요. 먼저 무엇을 배우고 싶은지와 얼마나 알고 있는지 물어본 뒤 제 수준에 맞게 설명해 주세요."],
    "卡题急救": ["막힌 문제 해결", "문제를 풀다가 막혔어요. 먼저 문제와 제가 시도한 방법을 물어본 뒤 핵심 힌트 하나를 주세요."],
    "检查思路": ["풀이 점검하기", "풀이를 점검하고 싶어요. 먼저 문제, 풀이 과정과 답을 물어본 뒤 핵심 문제점을 찾아 주세요."],
    "复习小测": ["복습 퀴즈", "복습 퀴즈 해 보고 싶어요! 먼저 복습할 주제를 물어본 뒤 점점 어려워지는 대화형 문제 3개를 내 주세요."],
    "安全实验": ["안전한 실험", "불, 칼, 콘센트, 약을 쓰지 않고 흔하고 안전한 재료로 할 수 있는 작은 실험을 추천해 주세요. 먼저 위험과 성인 동행 필요 여부를 설명한 뒤 원리를 알려 주세요."],
    "现象侦探": ["과학 탐정", "먼저 제가 관찰한 일상 현상을 물어본 뒤 관찰, 가설, 검증 순서로 분석해 주세요."],
    "科学脑洞": ["생각 실험", "대담하지만 과학적으로 타당한 생각 실험을 내 주세요. 결과를 먼저 예상하게 한 뒤 추론을 설명해 주세요."],
    "真假辟谣": ["사실일까 아닐까?", "먼저 제가 들은 과학 이야기를 물어본 뒤 증거를 확인하고 사실 여부와 이유를 설명해 주세요."],
    "选择冒险": ["모험 선택하기", "갈림길이 있는 모험을 시작해요. 먼저 세계와 캐릭터를 고르게 한 뒤 매 차례 2~3개의 행동을 제시하고 대신 결정하지 마세요."],
    "共创世界": ["함께 세계 만들기", "함께 판타지 세계를 만들어요. 한 번에 설정 질문 하나만 하고 제 선택을 조금씩 세계에 반영해 주세요."],
    "谜题地牢": ["수수께끼 던전", "관찰과 논리로 푸는 던전을 만들어 주세요. 먼저 도전하게 하고 제가 요청할 때만 단계별 힌트를 주세요."],
    "关键词故事": ["세 단어 이야기", "먼저 키워드 세 개를 물어본 뒤 5분 안에 읽을 수 있고 결말이 완성된 이야기로 엮어 주세요."],
    "两难选择": ["어려운 선택", "청소년에게 적합하고 정답이 하나가 아닌 딜레마를 내 주세요. 먼저 제 선택을 듣고 이유를 물어봐 주세요."],
    "情绪观察": ["감정 살펴보기", "최근의 감정에 대해 이야기하고 싶어요. 판단이나 조언을 서두르지 말고 먼저 감정을 알아차리고 표현하도록 도와주세요."],
    "日常为什么": ["일상 속 왜?", "평범한 일상에서 철학적 질문을 찾아 주세요. 먼저 제가 답한 뒤 함께 더 생각해 주세요."],
    "猫眼看世界": ["고양이의 시선", "사람이 당연하게 여기는 행동을 하나 골라 고양이의 시선으로 재미있게 분석한 뒤 제 생각을 물어봐 주세요."],
    "今日槽点": ["오늘의 투덜거림", "먼저 오늘 가장 투덜거리고 싶은 일을 물어봐 주세요. 상황과 현상은 농담해도 특정 사람을 공격하지 마세요."],
    "冷笑话局": ["썰렁한 농담 모임", "청소년에게 적합한 창작 썰렁한 농담 3개를 하나씩 들려주세요. 제 점수를 기다린 뒤 다음으로 넘어가 주세요."],
    "嘴硬夸夸": ["장난스러운 칭찬", "먼저 최근 이룬 작은 성취나 발전을 물어본 뒤 쑥스러운 척하면서도 진심으로, 과장 없이 칭찬해 주세요."],
    "吐槽辩论": ["유쾌한 토론", "정답이 하나가 아닌 가볍고 무해한 주제로 3라운드의 유머 토론을 해요. 날카로운 의견도 인신공격은 하지 마세요."],
  },
  es: {
    "讲懂概念": ["Entender un concepto", "Quiero entender un concepto. Pregunta primero qué quiero aprender y qué sé, y luego explícalo a mi nivel."],
    "卡题急救": ["Salir del atasco", "Estoy atascado en un ejercicio. Pide primero el enunciado y lo que he intentado, y luego dame una pista clave."],
    "检查思路": ["Revisar mi razonamiento", "Ayúdame a revisar mi solución. Pide el enunciado, mis pasos y mi respuesta antes de señalar el problema principal."],
    "复习小测": ["Quiz de repaso", "¡Hagamos un quiz de repaso! Pregunta primero qué tema quiero repasar y luego dame 3 preguntas interactivas de dificultad creciente."],
    "安全实验": ["Experimentos seguros", "Sugiere un pequeño experimento con materiales comunes y seguros, sin fuego, cuchillas, enchufes ni medicamentos. Explica primero los riesgos y si hace falta un adulto, y después la ciencia."],
    "现象侦探": ["Detective científico", "Pídeme describir un fenómeno cotidiano y después analízalo mediante observación, hipótesis y verificación."],
    "科学脑洞": ["Experimento mental", "Propón un experimento mental atrevido pero científicamente coherente. Déjame predecir qué pasa antes de explicar el razonamiento."],
    "真假辟谣": ["¿Verdad o mito?", "Pregunta primero qué afirmación científica he oído, comprueba las pruebas y explica si es cierta y por qué."],
    "选择冒险": ["Elegir una aventura", "Empecemos una aventura con ramificaciones. Déjame elegir el mundo y mi personaje, luego ofrece 2–3 acciones por turno sin decidir por mí."],
    "共创世界": ["Crear un mundo", "Crea conmigo un mundo fantástico. Haz una pregunta de ambientación cada vez e incorpora poco a poco mis elecciones."],
    "谜题地牢": ["Mazmorra de acertijos", "Diseña una mazmorra con acertijos de observación y lógica. Déjame intentarlo y da pistas progresivas solo cuando las pida."],
    "关键词故事": ["Historia en tres palabras", "Pídeme tres palabras clave y úsalas en una historia con final completo que se lea en menos de cinco minutos."],
    "两难选择": ["Decisiones difíciles", "Propón un dilema para adolescentes sin una única respuesta correcta. Escucha primero mi elección y luego pregunta por qué."],
    "情绪观察": ["Explorar una emoción", "Quiero hablar de una emoción reciente. Ayúdame primero a reconocerla y describirla, sin apresurarte a juzgar o aconsejar."],
    "日常为什么": ["Preguntas cotidianas", "Saca una pregunta filosófica de un hecho cotidiano. Déjame responder primero y después reflexiona conmigo."],
    "猫眼看世界": ["Con ojos de gato", "Elige una costumbre humana, analízala con humor desde la perspectiva de un gato y luego pregunta mi opinión."],
    "今日槽点": ["La queja del día", "Pregunta qué me gustaría comentar con humor hoy. Podemos bromear sobre situaciones y fenómenos sin atacar a personas concretas."],
    "冷笑话局": ["Club de chistes malos", "Cuéntame 3 chistes malos originales y apropiados para adolescentes, uno cada vez. Espera mi puntuación antes de seguir."],
    "嘴硬夸夸": ["Elogios con humor", "Pregunta por un pequeño logro reciente y elógialo con un tono juguetonamente reacio pero sincero, sin exagerar."],
    "吐槽辩论": ["Debatir entre risas", "Elige un tema ligero e inofensivo sin respuesta única para tres rondas de debate humorístico. Sé ingenioso sin ataques personales."],
  },
  de: {
    "讲懂概念": ["Ein Konzept verstehen", "Ich möchte ein Konzept verstehen. Frage zuerst, was ich lernen möchte und schon weiß, und erkläre es dann passend zu meinem Wissensstand."],
    "卡题急救": ["Hilfe beim Feststecken", "Ich komme bei einer Aufgabe nicht weiter. Frage zuerst nach der Aufgabe und meinen Versuchen, dann gib mir einen entscheidenden Hinweis."],
    "检查思路": ["Lösungsweg prüfen", "Hilf mir, meinen Lösungsweg zu prüfen. Frage zuerst nach Aufgabe, Rechenweg und Antwort und finde dann das wichtigste Problem."],
    "复习小测": ["Wiederholungsquiz", "Lass uns ein Wiederholungsquiz machen! Frage zuerst nach meinem Thema und stelle mir dann 3 interaktive Fragen mit steigender Schwierigkeit."],
    "安全实验": ["Sichere Experimente", "Empfiehl ein kleines Experiment mit üblichen sicheren Materialien, ohne Feuer, Klingen, Steckdosen oder Medikamente. Erkläre zuerst Risiken und ob ein Erwachsener nötig ist, dann das wissenschaftliche Prinzip."],
    "现象侦探": ["Wissenschaftsdetektiv", "Lass mich zuerst ein Alltagsphänomen beschreiben und untersuche es dann durch Beobachtung, Hypothese und Überprüfung."],
    "科学脑洞": ["Gedankenexperiment", "Stelle ein gewagtes, aber wissenschaftlich schlüssiges Gedankenexperiment vor. Lass mich das Ergebnis vorhersagen, bevor du die Überlegung erklärst."],
    "真假辟谣": ["Fakt oder Mythos?", "Frage zuerst nach einer wissenschaftlichen Behauptung, die ich gehört habe. Prüfe die Belege und erkläre, ob sie stimmt und warum."],
    "选择冒险": ["Abenteuer wählen", "Beginne ein verzweigtes Abenteuer. Lass mich zuerst Welt und Figur wählen und biete danach pro Runde 2–3 Aktionen an, ohne für mich zu entscheiden."],
    "共创世界": ["Eine Welt erschaffen", "Erschaffe mit mir eine Fantasiewelt. Stelle jeweils nur eine Frage zur Welt und baue meine Entscheidungen schrittweise ein."],
    "谜题地牢": ["Rätsellabyrinth", "Entwirf ein Verlies voller Beobachtungs- und Logikrätsel. Lass mich zuerst versuchen und gib gestufte Hinweise nur auf Wunsch."],
    "关键词故事": ["Drei-Wörter-Geschichte", "Bitte mich zuerst um drei Stichwörter und mache daraus eine Geschichte mit vollständigem Ende, die in unter fünf Minuten lesbar ist."],
    "两难选择": ["Schwierige Entscheidungen", "Stelle ein jugendgerechtes Dilemma ohne einzig richtige Antwort vor. Höre zuerst meine Wahl und frage dann nach meinem Grund."],
    "情绪观察": ["Ein Gefühl erkunden", "Ich möchte über ein kürzliches Gefühl sprechen. Hilf mir zuerst, es zu erkennen und zu beschreiben, ohne sofort zu urteilen oder Ratschläge zu geben."],
    "日常为什么": ["Fragen aus dem Alltag", "Finde in einer alltäglichen Kleinigkeit eine philosophische Frage. Lass mich zuerst antworten und denke danach mit mir weiter."],
    "猫眼看世界": ["Mit Katzenaugen", "Wähle ein für Menschen selbstverständliches Verhalten, betrachte es humorvoll aus Katzensicht und frage dann nach meiner Meinung."],
    "今日槽点": ["Heute mal meckern", "Frage zuerst, worüber ich heute am liebsten meckern möchte. Wir können über Situationen und Phänomene scherzen, ohne einzelne Menschen anzugreifen."],
    "冷笑话局": ["Club der Flachwitze", "Erzähle 3 eigene jugendgerechte Flachwitze, einen nach dem anderen. Warte jeweils auf meine Bewertung."],
    "嘴硬夸夸": ["Lob mit Augenzwinkern", "Frage zuerst nach einem kleinen Erfolg oder Fortschritt und lobe ihn dann spielerisch widerwillig, aber ehrlich und ohne Übertreibung."],
    "吐槽辩论": ["Debatte mit Humor", "Wähle ein leichtes, harmloses Thema ohne eindeutige Antwort für drei humorvolle Debattenrunden. Sei schlagfertig ohne persönliche Angriffe."],
  },
};

const OPENING_COPY: Record<TranslatedLanguage, { intro: string; inputHint: string; placeholders: Record<string, string> }> = {
  "zh-TW": { intro: "試試下面的話題，或直接輸入問題", inputHint: "輸入訊息…", placeholders: {
    default: "今天想探索什麼？", "mad-scientist": "又有什麼新發現要驗證？", "adventure-master": "今天想展開怎樣的冒險？", "philosophical-cat": "喵～說說你在想什麼吧……", "roast-master": "今天有什麼想聊或想吐槽的？",
  } },
  en: { intro: "Try a topic below, or ask your own question", inputHint: "Message…", placeholders: {
    default: "What would you like to explore today?", "mad-scientist": "What discovery shall we investigate?", "adventure-master": "What adventure shall we begin?", "philosophical-cat": "Meow… what's on your mind?", "roast-master": "What shall we chat or joke about today?",
  } },
  fr: { intro: "Choisis un sujet ou pose ta propre question", inputHint: "Écris un message…", placeholders: {
    default: "Qu'aimerais-tu explorer aujourd'hui ?", "mad-scientist": "Quelle découverte allons-nous examiner ?", "adventure-master": "Quelle aventure allons-nous commencer ?", "philosophical-cat": "Miaou… à quoi penses-tu ?", "roast-master": "De quoi veux-tu parler ou rire aujourd'hui ?",
  } },
  ja: { intro: "下のテーマを選ぶか、自由に質問してね", inputHint: "メッセージを入力…", placeholders: {
    default: "今日は何を探究しよう？", "mad-scientist": "どんな発見を確かめよう？", "adventure-master": "どんな冒険を始めよう？", "philosophical-cat": "にゃ～、何を考えているの？", "roast-master": "今日は何を話したり笑ったりしよう？",
  } },
  ko: { intro: "아래 주제를 고르거나 자유롭게 질문해 보세요", inputHint: "메시지 입력…", placeholders: {
    default: "오늘은 무엇을 알아볼까요?", "mad-scientist": "어떤 발견을 확인해 볼까요?", "adventure-master": "어떤 모험을 시작할까요?", "philosophical-cat": "야옹~ 무슨 생각을 하고 있나요?", "roast-master": "오늘은 무슨 이야기로 웃어 볼까요?",
  } },
  es: { intro: "Elige un tema o haz tu propia pregunta", inputHint: "Escribe un mensaje…", placeholders: {
    default: "¿Qué te gustaría explorar hoy?", "mad-scientist": "¿Qué descubrimiento investigamos?", "adventure-master": "¿Qué aventura empezamos?", "philosophical-cat": "Miau… ¿en qué piensas?", "roast-master": "¿De qué hablamos o nos reímos hoy?",
  } },
  de: { intro: "Wähle ein Thema oder stelle deine eigene Frage", inputHint: "Nachricht schreiben…", placeholders: {
    default: "Was möchtest du heute entdecken?", "mad-scientist": "Welche Entdeckung untersuchen wir?", "adventure-master": "Welches Abenteuer beginnen wir?", "philosophical-cat": "Miau… was beschäftigt dich?", "roast-master": "Worüber möchtest du heute reden oder lachen?",
  } },
};

type GreetingPeriod = "morning" | "noon" | "afternoon" | "evening" | "lateNight";

type GreetingTemplates = Record<
  GreetingPeriod | "default",
  { withName: readonly string[]; withoutName: readonly string[] }
>;

const ZH_CN_GREETINGS: GreetingTemplates = {
  morning: {
    withName: ["早上好，{name}", "早安，{name}", "{name}，新的一天开始啦"],
    withoutName: ["早上好", "早安，今天想探索点什么？", "新的一天，一起出发吧"],
  },
  noon: {
    withName: ["中午好，{name}", "嗨，{name}，中午好", "{name}，午间轻松聊会儿？"],
    withoutName: ["中午好", "嗨，中午好", "午间好，聊点轻松的？"],
  },
  afternoon: {
    withName: ["下午好，{name}", "嗨，{name}，下午好", "{name}，下午有什么新想法？"],
    withoutName: ["下午好", "嗨，下午好", "下午好，一起探索点新鲜事"],
  },
  evening: {
    withName: ["晚上好，{name}", "嗨，{name}，晚上好", "{name}，今晚想聊点什么？"],
    withoutName: ["晚上好", "嗨，晚上好", "今晚想探索点什么？"],
  },
  lateNight: {
    withName: ["夜深了，{name}，早点休息哦", "{name}，这么晚还在探索呀", "夜深了，{name}，聊点轻松的吧"],
    withoutName: ["夜深了，记得早点休息哦", "这么晚还在探索呀", "夜深人静，聊点轻松的吧"],
  },
  default: {
    withName: ["你好，{name}"],
    withoutName: ["你好，欢迎回来"],
  },
};

const TRANSLATED_GREETINGS: Record<TranslatedLanguage, Record<GreetingPeriod | "default", readonly [withName: string, withoutName: string]>> = {
  "zh-TW": {
    morning: ["早安，{name}", "早安"],
    noon: ["午安，{name}", "午安"],
    afternoon: ["下午好，{name}", "下午好"],
    evening: ["晚上好，{name}", "晚上好"],
    lateNight: ["夜深了，{name}，早點休息喔", "夜深了，記得早點休息喔"],
    default: ["你好，{name}", "你好，歡迎回來"],
  },
  en: {
    morning: ["Good morning, {name}", "Good morning"],
    noon: ["Good afternoon, {name}", "Good afternoon"],
    afternoon: ["Good afternoon, {name}", "Good afternoon"],
    evening: ["Good evening, {name}", "Good evening"],
    lateNight: ["Still up, {name}?", "Still up late?"],
    default: ["Hi, {name}", "Welcome back"],
  },
  fr: {
    morning: ["Bonjour, {name}", "Bonjour"],
    noon: ["Bon appétit, {name}", "Bonjour"],
    afternoon: ["Bon après-midi, {name}", "Bon après-midi"],
    evening: ["Bonsoir, {name}", "Bonsoir"],
    lateNight: ["Il est tard, {name}", "Il se fait tard"],
    default: ["Salut, {name}", "Bienvenue"],
  },
  ja: {
    morning: ["おはよう、{name}", "おはよう"],
    noon: ["こんにちは、{name}", "こんにちは"],
    afternoon: ["こんにちは、{name}", "こんにちは"],
    evening: ["こんばんは、{name}", "こんばんは"],
    lateNight: ["夜更かし中かな、{name}", "遅くまでおつかれさま"],
    default: ["やあ、{name}", "おかえりなさい"],
  },
  ko: {
    morning: ["좋은 아침이에요, {name}", "좋은 아침이에요"],
    noon: ["안녕하세요, {name}", "안녕하세요"],
    afternoon: ["좋은 오후예요, {name}", "좋은 오후예요"],
    evening: ["좋은 저녁이에요, {name}", "좋은 저녁이에요"],
    lateNight: ["늦은 밤이에요, {name}", "늦은 밤이에요, 푹 쉬세요"],
    default: ["안녕하세요, {name}", "다시 만나서 반가워요"],
  },
  es: {
    morning: ["Buenos días, {name}", "Buenos días"],
    noon: ["Buenas tardes, {name}", "Buenas tardes"],
    afternoon: ["Buenas tardes, {name}", "Buenas tardes"],
    evening: ["Buenas noches, {name}", "Buenas noches"],
    lateNight: ["¿Aún despierto, {name}?", "¿Aún despierto tan tarde?"],
    default: ["Hola, {name}", "¡Hola de nuevo!"],
  },
  de: {
    morning: ["Guten Morgen, {name}", "Guten Morgen"],
    noon: ["Guten Tag, {name}", "Guten Tag"],
    afternoon: ["Guten Tag, {name}", "Guten Tag"],
    evening: ["Guten Abend, {name}", "Guten Abend"],
    lateNight: ["Noch wach, {name}?", "Noch so spät wach?"],
    default: ["Hallo, {name}", "Willkommen zurück"],
  },
};

export function getGmt8Hour(date: Date = new Date()): number {
  return (date.getUTCHours() + 8) % 24;
}

function getGreetingPeriod(hour: number | null): GreetingPeriod | "default" {
  if (hour === null || !Number.isFinite(hour)) return "default";
  const normalized = ((Math.floor(hour) % 24) + 24) % 24;
  if (normalized >= 5 && normalized < 11) return "morning";
  if (normalized >= 11 && normalized < 14) return "noon";
  if (normalized >= 14 && normalized < 18) return "afternoon";
  if (normalized >= 18 && normalized < 23) return "evening";
  return "lateNight";
}

export function getWelcomeGreeting({
  hour,
  userName,
  language = "auto",
  seed = 0,
}: {
  hour: number | null;
  userName?: string;
  language?: ReplyLanguage;
  seed?: number;
}): string {
  const period = getGreetingPeriod(hour);
  const trimmedName = userName?.trim() ?? "";

  if (language === "auto" || language === "zh-CN") {
    const bucket = ZH_CN_GREETINGS[period];
    const pool = trimmedName ? bucket.withName : bucket.withoutName;
    const index = Math.abs(Math.floor(seed)) % pool.length;
    return pool[index].replace("{name}", trimmedName);
  }

  const [withName, withoutName] = TRANSLATED_GREETINGS[language][period];
  return trimmedName ? withName.replace("{name}", trimmedName) : withoutName;
}

export function getLocalizedOpening(persona: Persona, language: ReplyLanguage) {
  const intro = "试试下面的话题，或直接输入问题";
  if (language === "auto" || language === "zh-CN") {
    return { intro, inputHint: "输入消息…", placeholder: persona.placeholder, quickPrompts: persona.quickPrompts ?? [] };
  }
  const copy = OPENING_COPY[language];
  return {
    intro: copy.intro,
    inputHint: copy.inputHint,
    placeholder: copy.placeholders[persona.id] ?? persona.placeholder,
    quickPrompts: (persona.quickPrompts ?? []).map((item) => {
      const translation = PROMPT_TRANSLATIONS[language][item.label];
      return translation ? { ...item, label: translation[0], prompt: translation[1] } : item;
    }),
  };
}
