/**
 * Prompts for authoring a scenario with the teacher's own AI assistant.
 *
 * No model runs on our side: the teacher copies a prompt into whatever chat
 * assistant they use, and pastes its answer back. The answer is imported as is
 * through import-json, so everything the assistant needs to produce a file the
 * importer accepts first time has to be in the prompt — the shape, the
 * encodings the validator insists on, and how the platform runs each script.
 *
 * The contract below mirrors ocf-core's SeedScenarioInput
 * (src/scenarios/dto/scenarioCustomDto.go) and the import validator
 * (src/scenarios/services/scenarioContentValidation.go). A change to either
 * must be made here too, or assistants will keep writing files the server
 * refuses. The validator's refusals are pasted back to the assistant verbatim
 * (buildFixPrompt), so a drift costs a round trip rather than a broken
 * scenario.
 *
 * The instructions exist in French and in English (PROMPT_TEXT), chosen
 * separately from the language of the scenario's content.
 */

export type ScenarioAiStepType = 'terminal' | 'flag' | 'quiz' | 'info' | 'survey'
export type ScenarioAiLevel = 'beginner' | 'intermediate' | 'advanced'
export type ScenarioAiLanguage = 'fr' | 'en'

export const SCENARIO_AI_STEP_TYPES: ScenarioAiStepType[] = ['terminal', 'flag', 'quiz', 'info', 'survey']

// Effect names accepted by ocf-banner in the container, for the step editor
// and the prompt alike. Kept in step with the tool rather than invented here:
// an unknown name draws nothing, and the failure is silent from the trainer's
// side.
export const BANNER_EFFECTS = ['decrypt', 'slide', 'unstable', 'fireworks', 'burn', 'rings', 'beams', 'matrix', 'rain'] as const

/**
 * What the platform can run, as GET /terminals/distributions, /terminals/sizes
 * and /terminals/catalog-features report it. An empty list means it could not
 * be read, and the prompt falls back to safe defaults for that part.
 */
export interface ScenarioAiCatalog {
  distributions: Array<{ name: string; description?: string; os_type?: string; min_size_key?: string; supported_features?: string[] }>
  sizes: Array<{ key: string; name?: string; memory?: string; disk?: string }>
  features?: Array<{ key: string; name?: string; description?: string; min_size_key?: string; always_available?: boolean }>
}

/** What the platform offers that the prompt should advertise. */
export interface PromptOptions {
  // Step banners (intro/outro effects), behind the scenario_step_effects flag.
  effects?: boolean
  // A lab's topology and a step's machine, behind the multi_machine_labs switch.
  multiMachine?: boolean
}

export interface ScenarioAiBrief {
  description: string
  language: ScenarioAiLanguage
  level: ScenarioAiLevel
  stepCount: number
  stepTypes: ScenarioAiStepType[]
}

/**
 * The words of every prompt, in each language the instructions can be given
 * in. The two tables say the same things in the same order: only the prose is
 * translated. Field names, enum values, variable names and code stay
 * identical, because they are what the importer reads — the unit tests compare
 * the two tables on exactly those tokens.
 */
interface PromptText {
  languageNames: Record<ScenarioAiLanguage, string>
  // `effects`: whether step banners are offered (the scenario_step_effects
  // flag). Off, the fields are not advertised; the importer still accepts them.
  // `multiMachine`: whether multi-machine labs are on (the multi_machine_labs
  // switch); off, the topology and a step's machine are not advertised.
  contract: (effects: boolean, multiMachine: boolean) => string
  rules: (multiMachine: boolean) => string
  createRole: string
  improveRole: string
  labHeading: string
  labLines: (language: string, code: ScenarioAiLanguage, level: ScenarioAiLevel, stepCount: number, types: string) => string
  changeHeading: string
  changeRules: string
  catalogHeading: string
  distributions: string
  noDistributions: string
  sizes: string
  noSizes: string
  features: string
  noFeatures: string
  minimumSize: (key: string) => string
  featuresWord: string
  worksEverywhere: string
  ram: string
  disk: string
  exampleHeading: string
  currentHeading: string
  answerHeading: string
  createAnswer: string
  improveAnswer: string
  answerFormat: string
  fixIntro: string
  fixOutro: string
}

// The lab file's "topology" block and a step's "machine", as ocf-core's
// importer reads them (labTopologyFile.go).
const EN_TOPOLOGY = `- "topology" (object): the lab's network, for a lab with several machines. Leave it out for a lab with one machine. {"machines": [{"name", "order", "x", "y", "template", "machine"}], "switches": [{"name", "kind", "x", "y"}], "cables": [{"machine", "port", "switch", "vlan", "tagged_vlans"}]}.
  - Machines: "name" is the hostname, lowercase letters, digits and hyphens, unique in the lab. "order" 0 is the main machine: it takes only "name", "x" and "y", and its machine is the lab's own fields above. Every other machine takes either "template" (the name of a public machine template) or "machine" (the machine fields above: "instance_type", "compatible_instance_types", "os_type", "hostname", "required_features", "build_features", "setup_script", and "ports": [{"name", "role"}], with "role" one of "wan", "lan", "mgmt"). "x" and "y" place it on the drawing.
  - Switches: "kind" is "lab" (an isolated switch, no DHCP: a lab that needs addresses includes a machine that serves them) or "internet" (the way out, at most one). At most 8 switches.
  - Cables: "machine" and "switch" are names, "port" is one of the machine's ports ("eth0" when it names none). A port takes one cable. "vlan" (1 to 4094) makes it an access port, "tagged_vlans" (array) a trunk; never both, neither for an untagged port.
`
const FR_TOPOLOGY = `- "topology" (objet) : le réseau du lab, pour un lab de plusieurs machines. À omettre pour un lab d'une seule machine. {"machines": [{"name", "order", "x", "y", "template", "machine"}], "switches": [{"name", "kind", "x", "y"}], "cables": [{"machine", "port", "switch", "vlan", "tagged_vlans"}]}.
  - Machines : "name" est le nom d'hôte, en minuscules, chiffres et tirets, unique dans le lab. "order" 0 est la machine principale : elle ne prend que "name", "x" et "y", et sa machine est celle des champs du lab ci-dessus. Toute autre machine prend soit "template" (le nom d'un template de machine public), soit "machine" (les champs de machine ci-dessus : "instance_type", "compatible_instance_types", "os_type", "hostname", "required_features", "build_features", "setup_script", et "ports" : [{"name", "role"}], avec "role" parmi "wan", "lan", "mgmt"). "x" et "y" la placent sur le schéma.
  - Switchs : "kind" vaut "lab" (un switch isolé, sans DHCP : un lab qui a besoin d'adresses inclut une machine qui les distribue) ou "internet" (la sortie, un au plus). 8 switchs au plus.
  - Câbles : "machine" et "switch" sont des noms, "port" est l'un des ports de la machine ("eth0" si elle n'en nomme aucun). Un port ne prend qu'un câble. "vlan" (de 1 à 4094) en fait un port d'accès, "tagged_vlans" (tableau) un trunk ; jamais les deux, aucun des deux pour un port non taggé.
`
const EN_STEP_MACHINE = `- "machine" (string): the name of the lab machine the step's scripts run on. Leave it out for the main machine.
`
const FR_STEP_MACHINE = `- "machine" (chaîne) : le nom de la machine du lab sur laquelle s'exécutent les scripts de l'étape. À omettre pour la machine principale.
`


// How many machines the learner gets, with multi-machine labs off, then on.
// The browser's sizes are ocf-core's BrowserCapabilities (runtime.go).
const EN_ONE_MACHINE = 'The learner gets ONE Linux container (an LXC system container) and a root shell in it. There is no second machine: to teach something with several machines, run Docker inside the container (size "M" or larger, network required, and the setup script installs Docker).'
const FR_ONE_MACHINE = 'L\'apprenant dispose d\'UN SEUL conteneur Linux (un conteneur système LXC) et d\'un shell root dans celui-ci. Il n\'y a pas de deuxième machine : pour enseigner quelque chose qui demande plusieurs machines, faites tourner Docker dans le conteneur (taille "M" ou plus, réseau requis, et Docker installé par le script de préparation).'
const EN_MACHINES = 'The learner gets a Linux container (an LXC system container) and a root shell in it. A lab that needs several machines describes them and their network in "topology": each is a container of its own. In the learner\'s browser ("machine": "local"), every machine runs Debian, and the network is smaller: at most 4 machines, 8 switches and 4 cables per machine.'
const FR_MACHINES = 'L\'apprenant dispose d\'un conteneur Linux (un conteneur système LXC) et d\'un shell root dans celui-ci. Un lab qui demande plusieurs machines les décrit, avec leur réseau, dans "topology" : chacune est un conteneur à part. Dans le navigateur de l\'apprenant ("machine" : "local"), toutes les machines tournent sous Debian et le réseau est plus petit : 4 machines, 8 switchs et 4 câbles par machine au plus.'

const EN: PromptText = {
  languageNames: { fr: 'French', en: 'English' },
  contract: (effects, multiMachine) => `## The JSON format

Answer with ONE JSON object. Every field not marked required may be left out.

Lab fields:
- "title" (required, string): the lab's name. It also identifies the lab: importing a file with the same title again updates that lab instead of creating a new one.
- "description" (string): one or two sentences for the catalogue card.
- "difficulty": "beginner", "intermediate" or "advanced".
- "estimated_time_minutes" (integer).
- "instance_type" (string): the machine SIZE key, e.g. "S" or "M", not an operating system.
- "compatible_instance_types" (array of strings): the distribution names this lab is written for, most preferred first.
- "os_type" (string): "deb" for Debian/Ubuntu, "alpine" for Alpine. Must match the distribution.
- "hostname" (string): the terminal's host name, lowercase letters, digits and hyphens only.
- "required_features" (array of strings): session features the lab cannot run without, e.g. ["network"] when a script installs packages or downloads anything. Without "network" the container has NO network at all.
- "build_features" (array of strings): features held only while the container is being prepared, then removed, e.g. ["network"] to install packages in setup_script while the learner works offline.
- "flags_enabled" (boolean): true when the lab has flag steps.
- "crash_traps" (boolean): leave false.
- "port_exposure_allowed" (boolean): true only if the learner must publish a web port.
- "machine" (string): leave it out to run the lab in a container. "local" runs it in the learner's browser: a browser lab stays small, and the platform refuses a larger one and names its limits; the internet only through an internet switch, when the learner's plan allows it.
- "session_user" (integer uid): leave it out to let the learner be root. Set it (e.g. 1000) only when the lesson is about permissions, and create that user in setup_script.
- "intro_text" (markdown): shown before step 1.
- "finish_text" (markdown): shown after the last step.
- "setup_script" (bash): runs once as root when the container is created, before step 1.
- "objectives" (markdown list), "prerequisites" (markdown list): shown on the catalogue card.
- "default_locale" (string): the language every text field above is written in, e.g. "fr" or "en".
- "locales" (array of strings): every language the lab is offered in, default_locale included.
- "translations" (array): the lab's own text in other languages: [{"locale", "title", "description", "objectives", "prerequisites", "intro_text", "finish_text"}]. At most one entry per locale.
- "lexicon": an advanced vocabulary table. Never add one; keep it unchanged when the lab already has it.
${multiMachine ? EN_TOPOLOGY : ''}- "steps" (required, array, at least one): the steps, in the order the learner plays them. Do not number them.

Step fields:
- "title" (required, string).
- "step_type" (required): "terminal", "flag", "quiz", "info" or "survey".
- "text_content" (markdown): the instructions. A fenced code block whose closing fence is written \`\`\`{{exec}} becomes a block the learner clicks to run it in the terminal; \`\`\`{{copy}} makes it click-to-copy. Inline \`command\`{{exec}} works too.
- "hint_content" (markdown): progressive hints, revealed one by one. Write two or more, each under its own heading "### Hint 1", "### Hint 2", … (in French, "### Indice 1", …). The first nudges, the last nearly gives the answer.
- "verify_script" (bash): terminal steps only. See the rules below.
- "background_script" (bash): runs as root when the learner reaches the step, before they see it. Prepares that step's situation.
- "background_timeout_seconds" (integer): leave out unless a background script needs more than a minute.
- "foreground_script": leave out. It is typed into the learner's live shell.
${multiMachine ? EN_STEP_MACHINE : ''}${effects ? `- "intro_effect", "outro_effect": leave out unless asked; otherwise one of ${BANNER_EFFECTS.join(', ')}. "intro_text", "outro_text": the banner's words (max 500 characters).
` : ''}- "show_immediate_feedback" (boolean, quiz steps only): true shows right/wrong after each answer and lets the learner retry (a learning quiz); false is exam mode: one attempt, no correction, only the score.
- "quiz_scoring_mode" (quiz steps only): "all_or_nothing" (the default) counts a question only when it is exactly right; "partial" gives each right option ticked its share of the points and takes back "quiz_wrong_penalty" times that share for each wrong one, and the quiz total never goes below 0; "partial_question_floor" is the same except that no question scores below 0, so a wrong guess cannot pull the grade down.
- "quiz_wrong_penalty" (number, 0 to 10, default 1): "partial" and "partial_question_floor" modes only. 0.25 is a usual exam penalty.
- "show_terminal" (boolean, quiz and survey steps only): true opens the step with the terminal docked beside the questions, for questions about what the terminal just showed. Leave out otherwise.
- "ungraded" (boolean, any step): true leaves the step out of the grade, as a survey is. Leave out unless the grade must come from other steps only.
- "flag_path" (string): flag steps only. See the flag rules below.
- "questions" (array): quiz steps only, at least one. See the quiz rules below.
- "translations" (array): this step's text in other languages: [{"locale", "title", "text_content", "hint_content"${effects ? ', "intro_text", "outro_text"' : ''}}]. At most one entry per locale. Scripts are never translated.

Never include ids, "order" on steps, an organization, "is_public" or any flag value.`,
  rules: multiMachine => `## How the platform runs a lab

${multiMachine ? EN_MACHINES : EN_ONE_MACHINE}

### Terminal steps
- The learner clicks Verify. The verify_script then runs as root in the container, with a 10-second limit. Exit code 0 means the step is passed; anything else means "not yet".
- Check the RESULT, never the command typed: test that the file exists with the right content, the service is active, the user exists, the port answers. Never read shell history.
- Make it idempotent and read-only: running it ten times must change nothing in the container.
- On failure, print ONE short line to stderr telling the learner what is still missing (it is shown to them), in the content language. Example: \`[ -d /srv/app ] || { echo "The directory /srv/app does not exist yet." >&2; exit 1; }\`
- Start each script with #!/bin/bash and use \`set -u\`, not \`set -e\`, in verify scripts.
- A terminal step with no verify_script is passed by clicking Verify: use that only for "try this" steps.
- The answers already given to earlier quiz and survey steps are in /etc/ocf-quiz-answers.json, rewritten before each step starts: {"<step position from 0>": {"<question order>": "<answer as submitted>"}} ("2" for a multiple_choice, "[0,2]" for a multi_answer). No answers yet means no file. Scripts may read it to act on the learner's earlier choices.

### Flag steps (step_type "flag")
- The platform generates a secret flag per learner and per step. The learner must find it in the container and paste it.
- Either set "flag_path" to an absolute path under /tmp/, /home/, /var/ or /opt/: the platform writes the flag there (one line) when the step starts. The step's text then explains how to find or read it (e.g. it is in a file only a certain user can read).
- Or leave flag_path out and place it yourself in the step's background_script, which receives the flag in the environment variable OCF_FLAG_CURRENT. Read it, unset it immediately, then hide it: \`FLAG="$OCF_FLAG_CURRENT"; unset OCF_FLAG_CURRENT; echo "$FLAG" > /var/lib/app/secret.txt\`. Never leave it in a running process's environment.
- A background script may instead decide the answer itself by printing a line "OCF_ANSWER: <answer>". Use that when the answer is something the learner must compute (e.g. "how many lines contain ERROR?" after generating a random log).
- Flag steps have no verify_script. Set "flags_enabled": true on the lab.

### Quiz steps (step_type "quiz")
- Each question: {"order": 1, "question_text": "...", "question_type": "...", "options": "...", "correct_answer": "...", "explanation": "...", "points": 1}.
- "options" is a JSON array of strings ENCODED AS A STRING: "options": "[\\"ls\\", \\"cd\\", \\"pwd\\"]". At least 2 options.
- "multiple_choice": one right option; correct_answer is its 0-based index as a string: "0", "1", …
- "option_points" (multiple_choice only, optional): each option's own points, a JSON array of integers encoded as a string, one per option: "[3,1,0,2]". The question is worth its best option and earns the chosen one's; correct_answer must be a best option. Use it for decisions where some choices are better than others, not right or wrong.
- "multi_answer": several right options; correct_answer is the sorted index array without spaces, as a string: "[0,2]".
- "true_false": no options; correct_answer is "true" or "false".
- "free_text": no options; correct_answer is the exact expected text, kept short (one word or one command).
- "explanation" says why the answer is right; it is shown after answering.

### Survey steps (step_type "survey")
- A questionnaire for the learner's opinion or feedback, never graded. At least one question.
- Questions are written like quiz questions: {"order": 1, "question_text": "...", "question_type": "...", "options": "..."}, with "options" encoded as a string the same way.
- "question_type" is "multiple_choice", "multi_answer" (at least 2 options each) or "free_text" (no options).
- No correct_answer, explanation or points: there is no right answer. Every question is optional for the learner.

### Info steps (step_type "info")
- Text only, nothing to verify. Use them sparingly, for context between practical steps.

### General
- Keep the learner's container usable: never break the shell, sudo, networking or the package manager unless that IS the exercise, and never reboot or kill PID 1.
- The distribution images are minimal: do not assume python3, curl, nginx or any other tool is installed. Install what the lab needs in setup_script, with "network" in build_features (or in required_features if the learner needs the network too).
- Scripts run non-interactively: use apt-get -y, no prompts, no editors.
- Each step's background_script must work on its own: it may run on a fresh container where earlier steps were skipped, so create whatever it needs rather than assuming the learner did it.
- Write every text field (titles, text_content, hints, explanations, verify messages, intro and finish) in the content language. JSON keys and code stay in English.
### Writing for learners working alone
Learners often do these labs with no trainer in the room. Everything they need must be on the page, in the order they need it.
- Open every step with why it matters, then a short "what to understand" part that introduces every notion the step uses. Never use a term, tool or pattern before it has been introduced.
- Teach one notion at a time. Split a step that brings several new concepts or a lot of new syntax. Give the exact syntax of the language or tool the learner must write, with a small example that is not the answer.
- Introduce a new tool in its own short step, with a runnable example before the exercise that uses it.
- Write instructions as numbered points, one action each, with the exact command, path or value and the expected result. Inside a step, say "point 2", never "step 2": the platform numbers the steps itself.
- When the lab improves something, measure before and after, keep the first measure in its own file (and warn that rerunning with the same file name overwrites it), and explain how to read the result and its traps.
- When a helper command hides the real ones, show the real commands it runs.
- Keep quizzes short (two to four questions), right after the practice they test, each preceded by plain explanations of what it asks. Check understanding with quizzes rather than by asking for written notes, and end a session with an exam-mode quiz (show_immediate_feedback false) whose every question the session actually taught.
- Do not tell the learner what to do if a working step fails: only describe failures that really happen, in the verify message.
- Write the text the way a native speaker of the content language would, never as a word-for-word translation, and keep the English technical terms professionals use (cache, timeout, token, commit, push).
- The learner's first shell may open before setup_script finishes: put helper tools in /usr/local/bin rather than in shell aliases or exported variables.`,
  createRole: 'You are an expert Linux trainer writing a hands-on lab for the Labinux platform. The lab is imported as a JSON file, which the platform checks strictly: follow the format and rules below exactly.',
  improveRole: 'You are an expert Linux trainer improving a hands-on lab for the Labinux platform. The lab is a JSON file, which the platform checks strictly when it is imported back: follow the format and rules below exactly.',
  labHeading: '## The lab to write',
  labLines: (language, code, level, stepCount, types) => `- Content language: ${language}. Write every title, text, hint, question, explanation and verify message in ${language}; set "default_locale": "${code}" and "locales": ["${code}"].
- Level: ${level} (set "difficulty": "${level}").
- About ${stepCount} steps, using these step types: ${types}.`,
  changeHeading: '## What to change',
  changeRules: 'Keep everything the request does not ask you to change exactly as it is, including scripts and fields you do not understand. Do NOT change "title": it identifies the lab, and a new title would create a separate copy. To translate, add a "translations" entry (and the locale to "locales") instead of rewriting the original text.',
  catalogHeading: '## What this platform can run',
  distributions: 'Distributions (use these exact names in compatible_instance_types):',
  noDistributions: 'The distribution list is not available: leave compatible_instance_types out and use os_type "deb" (Debian).',
  sizes: 'Sizes (use the key in instance_type; pick the smallest that fits):',
  noSizes: 'The size list is not available: use instance_type "S", or "M" for anything that runs Docker.',
  features: 'Features (use these exact keys in required_features and build_features; a feature with a minimum size needs instance_type at least that size, and a distribution offers only the features listed for it unless the feature works everywhere):',
  noFeatures: 'The feature list is not available: the only feature to rely on is "network".',
  minimumSize: key => `minimum size "${key}"`,
  featuresWord: 'features',
  worksEverywhere: 'works on every distribution',
  ram: 'RAM',
  disk: 'disk',
  exampleHeading: '## A complete example of a valid answer',
  currentHeading: '## The current lab',
  answerHeading: '## Your answer',
  createAnswer: 'Before answering, check every verify script against the rules (exit 0 on success, checks results, idempotent) and every quiz answer against its options.',
  improveAnswer: 'Return the FULL updated lab: every step, not only the changed ones.',
  answerFormat: 'Answer with the JSON object only, in a single ```json code block, with no text before or after it.',
  fixIntro: 'The platform refused your JSON with these problems:',
  fixOutro: 'Fix every one of them and change nothing else. Answer with the full corrected JSON.'
}

const FR: PromptText = {
  languageNames: { fr: 'français', en: 'anglais' },
  contract: (effects, multiMachine) => `## Le format JSON

Répondez avec UN SEUL objet JSON. Tout champ qui n'est pas marqué obligatoire peut être omis.

Champs du lab :
- "title" (obligatoire, chaîne) : le nom du lab. Il sert aussi à l'identifier : importer à nouveau un fichier portant le même titre met ce lab à jour au lieu d'en créer un nouveau.
- "description" (chaîne) : une ou deux phrases pour la fiche du catalogue.
- "difficulty" : "beginner", "intermediate" ou "advanced".
- "estimated_time_minutes" (entier).
- "instance_type" (chaîne) : la clé de TAILLE de la machine, par exemple "S" ou "M", pas un système d'exploitation.
- "compatible_instance_types" (tableau de chaînes) : les noms des distributions pour lesquelles le lab est écrit, de la préférée à la moins préférée.
- "os_type" (chaîne) : "deb" pour Debian/Ubuntu, "alpine" pour Alpine. Doit correspondre à la distribution.
- "hostname" (chaîne) : le nom d'hôte du terminal, en minuscules, chiffres et tirets uniquement.
- "required_features" (tableau de chaînes) : les fonctionnalités de session sans lesquelles le lab ne peut pas fonctionner, par exemple ["network"] dès qu'un script installe des paquets ou télécharge quoi que ce soit. Sans "network", le conteneur n'a AUCUN accès réseau.
- "build_features" (tableau de chaînes) : des fonctionnalités accordées uniquement pendant la préparation du conteneur, puis retirées, par exemple ["network"] pour installer des paquets dans setup_script alors que l'apprenant travaille hors ligne.
- "flags_enabled" (booléen) : true si le lab comporte des étapes à drapeau.
- "crash_traps" (booléen) : laissez false.
- "port_exposure_allowed" (booléen) : true uniquement si l'apprenant doit publier un port web.
- "machine" (chaîne) : à omettre pour exécuter le lab dans un conteneur. "local" l'exécute dans le navigateur de l'apprenant : un lab dans le navigateur reste petit, et la plateforme refuse un lab plus grand en donnant ses limites ; internet seulement par un switch internet, si l'abonnement de l'apprenant le permet.
- "session_user" (uid entier) : à omettre pour que l'apprenant soit root. Ne le renseignez (par exemple 1000) que si la leçon porte sur les permissions, et créez cet utilisateur dans setup_script.
- "intro_text" (markdown) : affiché avant l'étape 1.
- "finish_text" (markdown) : affiché après la dernière étape.
- "setup_script" (bash) : s'exécute une seule fois en root à la création du conteneur, avant l'étape 1.
- "objectives" (liste markdown), "prerequisites" (liste markdown) : affichés sur la fiche du catalogue.
- "default_locale" (chaîne) : la langue dans laquelle sont rédigés tous les champs texte ci-dessus, par exemple "fr" ou "en".
- "locales" (tableau de chaînes) : toutes les langues dans lesquelles le lab est proposé, default_locale comprise.
- "translations" (tableau) : les textes du lab dans d'autres langues : [{"locale", "title", "description", "objectives", "prerequisites", "intro_text", "finish_text"}]. Une entrée au plus par langue.
- "lexicon" : une table de vocabulaire avancée. N'en ajoutez jamais ; laissez-la telle quelle si le lab en a déjà une.
${multiMachine ? FR_TOPOLOGY : ''}- "steps" (obligatoire, tableau, au moins une) : les étapes, dans l'ordre où l'apprenant les joue. Ne les numérotez pas.

Champs d'une étape :
- "title" (obligatoire, chaîne).
- "step_type" (obligatoire) : "terminal", "flag", "quiz", "info" ou "survey".
- "text_content" (markdown) : la consigne. Un bloc de code dont la clôture s'écrit \`\`\`{{exec}} devient un bloc que l'apprenant clique pour l'exécuter dans le terminal ; \`\`\`{{copy}} le rend copiable d'un clic. \`commande\`{{exec}} fonctionne aussi en ligne.
- "hint_content" (markdown) : des indices progressifs, révélés un par un. Écrivez-en au moins deux, chacun sous son propre titre "### Indice 1", "### Indice 2", … (en anglais, "### Hint 1", …). Le premier met sur la voie, le dernier donne presque la réponse.
- "verify_script" (bash) : étapes terminal uniquement. Voir les règles ci-dessous.
- "background_script" (bash) : s'exécute en root quand l'apprenant arrive à l'étape, avant qu'il ne la voie. Prépare la situation de l'étape.
- "background_timeout_seconds" (entier) : à omettre, sauf si un script d'arrière-plan a besoin de plus d'une minute.
- "foreground_script" : à omettre. Il est tapé dans le shell de l'apprenant.
${multiMachine ? FR_STEP_MACHINE : ''}${effects ? `- "intro_effect", "outro_effect" : à omettre sauf demande ; sinon l'une des valeurs ${BANNER_EFFECTS.join(', ')}. "intro_text", "outro_text" : le texte de la bannière (500 caractères au plus).
` : ''}- "show_immediate_feedback" (booléen, étapes quiz seulement) : true indique juste/faux après chaque réponse et permet de recommencer (un quiz d'apprentissage) ; false, c'est le mode examen : une seule tentative, pas de correction, seulement le score.
- "quiz_scoring_mode" (étapes quiz seulement) : "all_or_nothing" (par défaut) ne compte une question que si elle est exactement juste ; "partial" donne à chaque bonne option cochée sa part des points, et retire "quiz_wrong_penalty" fois cette part pour chaque mauvaise, sans que le total du quiz descende sous 0 ; "partial_question_floor" fait de même, mais aucune question ne descend sous 0, une réponse au hasard ne fait donc pas baisser la note.
- "quiz_wrong_penalty" (nombre, de 0 à 10, 1 par défaut) : modes "partial" et "partial_question_floor" seulement. 0.25 est une pénalité d'examen courante.
- "show_terminal" (booléen, étapes quiz et questionnaire seulement) : true ouvre l'étape avec le terminal ancré à côté des questions, pour des questions sur ce que le terminal vient de montrer. À omettre sinon.
- "ungraded" (booléen, toute étape) : true sort l'étape de la note, comme un questionnaire. À omettre, sauf si la note doit venir des autres étapes seulement.
- "flag_path" (chaîne) : étapes à drapeau uniquement. Voir les règles des drapeaux ci-dessous.
- "questions" (tableau) : étapes quiz uniquement, au moins une. Voir les règles des quiz ci-dessous.
- "translations" (tableau) : les textes de l'étape dans d'autres langues : [{"locale", "title", "text_content", "hint_content"${effects ? ', "intro_text", "outro_text"' : ''}}]. Une entrée au plus par langue. Les scripts ne se traduisent jamais.

N'incluez jamais d'identifiants, d'"order" sur les étapes, d'organisation, d'"is_public" ni aucune valeur de drapeau.`,
  rules: multiMachine => `## Comment la plateforme exécute un lab

${multiMachine ? FR_MACHINES : FR_ONE_MACHINE}

### Étapes terminal
- L'apprenant clique sur Vérifier. Le verify_script s'exécute alors en root dans le conteneur, avec une limite de 10 secondes. Le code de sortie 0 signifie que l'étape est réussie ; tout autre code signifie « pas encore ».
- Vérifiez le RÉSULTAT, jamais la commande tapée : testez que le fichier existe avec le bon contenu, que le service est actif, que l'utilisateur existe, que le port répond. Ne lisez jamais l'historique du shell.
- Rendez-le idempotent et en lecture seule : l'exécuter dix fois ne doit rien changer dans le conteneur.
- En cas d'échec, affichez sur stderr UNE ligne courte qui dit à l'apprenant ce qui manque encore (elle lui est montrée), dans la langue du contenu. Exemple : \`[ -d /srv/app ] || { echo "Le répertoire /srv/app n'existe pas encore." >&2; exit 1; }\`
- Commencez chaque script par #!/bin/bash et utilisez \`set -u\`, pas \`set -e\`, dans les scripts de vérification.
- Une étape terminal sans verify_script est validée d'un simple clic sur Vérifier : réservez cela aux étapes « essayez ceci ».
- Les réponses déjà données aux étapes quiz et questionnaire précédentes sont dans /etc/ocf-quiz-answers.json, réécrit avant chaque étape : {"<position de l'étape, depuis 0>": {"<order de la question>": "<réponse telle que soumise>"}} ("2" pour un multiple_choice, "[0,2]" pour un multi_answer). Pas encore de réponse, pas de fichier. Les scripts peuvent le lire pour tenir compte des choix précédents de l'apprenant.

### Étapes à drapeau (step_type "flag")
- La plateforme génère un drapeau secret par apprenant et par étape. L'apprenant doit le trouver dans le conteneur et le coller.
- Soit vous renseignez "flag_path" avec un chemin absolu sous /tmp/, /home/, /var/ ou /opt/ : la plateforme y écrit le drapeau (une ligne) au début de l'étape. Le texte de l'étape explique alors comment le trouver ou le lire (par exemple, il se trouve dans un fichier que seul un certain utilisateur peut lire).
- Soit vous omettez flag_path et le placez vous-même dans le background_script de l'étape, qui reçoit le drapeau dans la variable d'environnement OCF_FLAG_CURRENT. Lisez-la, supprimez-la aussitôt, puis cachez le drapeau : \`FLAG="$OCF_FLAG_CURRENT"; unset OCF_FLAG_CURRENT; echo "$FLAG" > /var/lib/app/secret.txt\`. Ne le laissez jamais dans l'environnement d'un processus en cours d'exécution.
- Un script d'arrière-plan peut aussi fixer lui-même la réponse en affichant une ligne "OCF_ANSWER: <réponse>". À utiliser quand la réponse est quelque chose que l'apprenant doit calculer (par exemple « combien de lignes contiennent ERROR ? » après avoir généré un journal aléatoire).
- Les étapes à drapeau n'ont pas de verify_script. Mettez "flags_enabled": true sur le lab.

### Étapes quiz (step_type "quiz")
- Chaque question : {"order": 1, "question_text": "...", "question_type": "...", "options": "...", "correct_answer": "...", "explanation": "...", "points": 1}.
- "options" est un tableau JSON de chaînes ENCODÉ DANS UNE CHAÎNE : "options": "[\\"ls\\", \\"cd\\", \\"pwd\\"]". Au moins 2 options.
- "multiple_choice" : une seule bonne option ; correct_answer est son index à partir de 0, sous forme de chaîne : "0", "1", …
- "option_points" (multiple_choice seulement, facultatif) : les points propres à chaque option, un tableau JSON d'entiers encodé en chaîne, un par option : "[3,1,0,2]". La question vaut sa meilleure option et rapporte celle choisie ; correct_answer doit désigner une meilleure option. Utile pour des décisions où certains choix valent mieux que d'autres, sans être justes ou faux.
- "multi_answer" : plusieurs bonnes options ; correct_answer est le tableau des index triés, sans espaces, sous forme de chaîne : "[0,2]".
- "true_false" : pas d'options ; correct_answer vaut "true" ou "false".
- "free_text" : pas d'options ; correct_answer est le texte exact attendu, court (un mot ou une commande).
- "explanation" explique pourquoi la réponse est juste ; elle s'affiche après la réponse.

### Étapes questionnaire (step_type "survey")
- Un questionnaire pour recueillir l'avis ou le ressenti de l'apprenant, jamais noté. Au moins une question.
- Les questions s'écrivent comme celles d'un quiz : {"order": 1, "question_text": "...", "question_type": "...", "options": "..."}, avec "options" encodé dans une chaîne de la même façon.
- "question_type" vaut "multiple_choice", "multi_answer" (au moins 2 options chacune) ou "free_text" (pas d'options).
- Ni correct_answer, ni explanation, ni points : il n'y a pas de bonne réponse. Chaque question est facultative pour l'apprenant.

### Étapes d'information (step_type "info")
- Du texte seul, rien à vérifier. À utiliser avec parcimonie, pour donner du contexte entre deux étapes pratiques.

### Règles générales
- Le conteneur de l'apprenant doit rester utilisable : ne cassez jamais le shell, sudo, le réseau ou le gestionnaire de paquets, sauf si c'est précisément l'exercice, et ne redémarrez jamais la machine ni ne tuez le PID 1.
- Les images des distributions sont minimales : ne supposez pas que python3, curl, nginx ou tout autre outil est installé. Installez ce dont le TP a besoin dans setup_script, avec "network" dans build_features (ou dans required_features si l'apprenant a aussi besoin du réseau).
- Les scripts s'exécutent sans interaction : utilisez apt-get -y, aucune question, aucun éditeur.
- Le background_script de chaque étape doit fonctionner seul : il peut s'exécuter sur un conteneur neuf où les étapes précédentes ont été sautées, donc créez tout ce dont il a besoin au lieu de supposer que l'apprenant l'a fait.
- Rédigez chaque champ texte (titres, text_content, indices, explications, messages de vérification, introduction et conclusion) dans la langue du contenu. Les clés JSON et le code restent en anglais.
### Écrire pour un apprenant en autonomie
Les apprenants font souvent ces TP sans formateur dans la salle. Tout ce dont ils ont besoin doit être sur la page, dans l'ordre où ils en ont besoin.
- Ouvrez chaque étape sur son intérêt, puis une courte partie « À comprendre » qui présente toutes les notions qu'elle utilise. N'employez jamais un terme, un outil ou un pattern avant de l'avoir présenté.
- Une notion à la fois. Découpez une étape qui apporte plusieurs concepts ou beaucoup de syntaxe nouvelle. Donnez la syntaxe exacte du langage ou de l'outil que l'apprenant doit écrire, avec un petit exemple qui n'est pas la réponse.
- Présentez un nouvel outil dans sa propre étape courte, avec un exemple à lancer avant l'exercice qui s'en sert.
- Rédigez les consignes en points numérotés, une action chacun, avec la commande, le chemin ou la valeur exacts, et le résultat attendu. Dans une étape, dites « point 2 », jamais « étape 2 » : la plateforme numérote elle-même les étapes.
- Quand le TP améliore quelque chose, mesurez avant et après, gardez la première mesure dans son propre fichier (en prévenant qu'une relance sous le même nom l'écrase), et expliquez comment lire le résultat et ses pièges.
- Quand une commande d'aide cache les vraies commandes, montrez celles qu'elle lance.
- Faites des quiz courts (deux à quatre questions), juste après la pratique qu'ils vérifient, chacun précédé d'explications simples sur ce qu'il demande. Vérifiez la compréhension par des quiz plutôt qu'en demandant des notes écrites, et terminez une séance par un quiz en mode examen (show_immediate_feedback à false) dont chaque question a vraiment été enseignée pendant la séance.
- N'expliquez pas quoi faire si une étape qui fonctionne échoue : ne décrivez que les échecs qui arrivent vraiment, dans le message de vérification.
- Écrivez comme un locuteur natif de la langue du contenu, jamais comme une traduction mot à mot, et gardez les termes techniques anglais qu'emploient les professionnels (cache, timeout, token, commit, push).
- Le premier shell de l'apprenant peut s'ouvrir avant la fin de setup_script : placez les outils d'aide dans /usr/local/bin plutôt que dans des alias ou des variables exportées.`,
  createRole: "Vous êtes un formateur Linux expert et vous rédigez un TP pratique pour la plateforme Labinux. Le TP est importé sous forme de fichier JSON, que la plateforme contrôle strictement : suivez exactement le format et les règles ci-dessous.",
  improveRole: "Vous êtes un formateur Linux expert et vous améliorez un TP pratique pour la plateforme Labinux. Le TP est un fichier JSON, que la plateforme contrôle strictement lorsqu'il est réimporté : suivez exactement le format et les règles ci-dessous.",
  labHeading: '## Le TP à rédiger',
  labLines: (language, code, level, stepCount, types) => `- Langue du contenu : ${language}. Rédigez chaque titre, texte, indice, question, explication et message de vérification en ${language} ; mettez "default_locale": "${code}" et "locales": ["${code}"].
- Niveau : ${level} (mettez "difficulty": "${level}").
- Environ ${stepCount} étapes, avec ces types d'étapes : ${types}.`,
  changeHeading: '## Ce qu\'il faut modifier',
  changeRules: 'Conservez à l\'identique tout ce que la demande ne vous demande pas de modifier, y compris les scripts et les champs que vous ne comprenez pas. Ne modifiez PAS "title" : il identifie le lab, et un nouveau titre créerait une copie séparée. Pour traduire, ajoutez une entrée dans "translations" (et la langue dans "locales") au lieu de réécrire le texte d\'origine.',
  catalogHeading: '## Ce que cette plateforme peut exécuter',
  distributions: 'Distributions (utilisez exactement ces noms dans compatible_instance_types) :',
  noDistributions: 'La liste des distributions n\'est pas disponible : omettez compatible_instance_types et utilisez os_type "deb" (Debian).',
  sizes: 'Tailles (mettez la clé dans instance_type ; choisissez la plus petite qui suffit) :',
  noSizes: 'La liste des tailles n\'est pas disponible : utilisez instance_type "S", ou "M" pour tout ce qui fait tourner Docker.',
  features: 'Fonctionnalités (utilisez exactement ces clés dans required_features et build_features ; une fonctionnalité qui a une taille minimale exige un instance_type au moins de cette taille, et une distribution ne propose que les fonctionnalités indiquées pour elle, sauf celles qui fonctionnent partout) :',
  noFeatures: 'La liste des fonctionnalités n\'est pas disponible : la seule sur laquelle compter est "network".',
  minimumSize: key => `taille minimale "${key}"`,
  featuresWord: 'fonctionnalités',
  worksEverywhere: 'fonctionne sur toutes les distributions',
  ram: 'de RAM',
  disk: 'de disque',
  exampleHeading: '## Un exemple complet de réponse valide',
  currentHeading: '## Le lab actuel',
  answerHeading: '## Votre réponse',
  createAnswer: 'Avant de répondre, vérifiez chaque script de vérification au regard des règles (exit 0 en cas de réussite, contrôle des résultats, idempotence) et chaque réponse de quiz au regard de ses options.',
  improveAnswer: 'Renvoyez le lab COMPLET mis à jour : toutes les étapes, pas seulement celles qui ont changé.',
  answerFormat: 'Répondez uniquement avec l\'objet JSON, dans un seul bloc de code ```json, sans aucun texte avant ni après.',
  fixIntro: 'La plateforme a refusé votre JSON pour les raisons suivantes :',
  fixOutro: 'Corrigez chacun de ces problèmes sans rien modifier d\'autre. Répondez avec le JSON complet corrigé.'
}

const PROMPT_TEXT: Record<ScenarioAiLanguage, PromptText> = { en: EN, fr: FR }

/**
 * A complete small scenario the importer accepts, shown to the assistant as
 * the model answer, in each content language. One step of each kind that
 * needs encoding care: a terminal step with a verify script, a quiz with both
 * answer encodings, and a flag step that places its own flag. Both have the
 * same shape and the same encodings; only the learner-facing text differs.
 */
export const EXAMPLE_SCENARIOS = {
  en: {
    title: 'Files and permissions: first steps',
    description: 'Create a directory, read a protected file and check what you learned.',
    difficulty: 'beginner',
    estimated_time_minutes: 15,
    instance_type: 'S',
    os_type: 'deb',
    hostname: 'lab',
    flags_enabled: true,
    crash_traps: false,
    default_locale: 'en',
    locales: ['en'],
    objectives: '- Create directories and files\n- Read file permissions',
    prerequisites: '- Open a terminal',
    intro_text: 'You are root on a fresh Debian machine called **lab**.',
    finish_text: 'Well done: you can now create files and read permissions.',
    steps: [
      {
        title: 'Create a project directory',
        step_type: 'terminal',
        text_content: 'Create the directory `/srv/project` and, inside it, a file `README` containing the word `hello`.\n\n```\nmkdir -p /srv/project\necho hello > /srv/project/README\n```{{exec}}',
        hint_content: '### Hint 1\nThe `mkdir` command creates directories; `-p` creates the parents too.\n\n### Hint 2\n`echo hello > /srv/project/README` writes the file.',
        verify_script: '#!/bin/bash\nset -u\n[ -d /srv/project ] || { echo "The directory /srv/project does not exist yet." >&2; exit 1; }\ngrep -qx hello /srv/project/README 2>/dev/null || { echo "/srv/project/README must contain the word hello." >&2; exit 1; }\nexit 0'
      },
      {
        title: 'Permissions quiz',
        step_type: 'quiz',
        show_immediate_feedback: true,
        text_content: 'Answer these questions about `ls -l` output.',
        questions: [
          {
            order: 1,
            question_text: 'In `-rw-r----- 1 root adm`, who may read the file?',
            question_type: 'multi_answer',
            options: '["root", "members of adm", "everyone"]',
            correct_answer: '[0,1]',
            explanation: 'The owner (root) has rw-, the group (adm) has r--, others have ---.',
            points: 1
          },
          {
            order: 2,
            question_text: 'Which command changes a file\'s permissions?',
            question_type: 'multiple_choice',
            options: '["chown", "chmod", "umask"]',
            correct_answer: '1',
            explanation: 'chmod changes the mode; chown changes the owner.',
            points: 1
          }
        ]
      },
      {
        title: 'Find the hidden flag',
        step_type: 'flag',
        text_content: 'A flag is hidden in a dot-file somewhere under `/opt/vault`. Find it, read it, and paste it below.',
        hint_content: '### Hint 1\n`ls` hides files whose name starts with a dot.\n\n### Hint 2\n`ls -la /opt/vault` shows them; then `cat` the file.',
        background_script: '#!/bin/bash\nFLAG="$OCF_FLAG_CURRENT"\nunset OCF_FLAG_CURRENT\nmkdir -p /opt/vault\necho "$FLAG" > /opt/vault/.secret\nchmod 600 /opt/vault/.secret'
      }
    ]
  },
  fr: {
    title: 'Fichiers et permissions : premiers pas',
    description: 'Créez un répertoire, lisez un fichier protégé et vérifiez ce que vous avez appris.',
    difficulty: 'beginner',
    estimated_time_minutes: 15,
    instance_type: 'S',
    os_type: 'deb',
    hostname: 'lab',
    flags_enabled: true,
    crash_traps: false,
    default_locale: 'fr',
    locales: ['fr'],
    objectives: '- Créer des répertoires et des fichiers\n- Lire les permissions d\'un fichier',
    prerequisites: '- Savoir ouvrir un terminal',
    intro_text: 'Vous êtes root sur une machine Debian toute neuve nommée **lab**.',
    finish_text: 'Bravo : vous savez maintenant créer des fichiers et lire des permissions.',
    steps: [
      {
        title: 'Créer un répertoire de projet',
        step_type: 'terminal',
        text_content: 'Créez le répertoire `/srv/project` et, à l\'intérieur, un fichier `README` contenant le mot `hello`.\n\n```\nmkdir -p /srv/project\necho hello > /srv/project/README\n```{{exec}}',
        hint_content: '### Indice 1\nLa commande `mkdir` crée des répertoires ; `-p` crée aussi les répertoires parents.\n\n### Indice 2\n`echo hello > /srv/project/README` écrit le fichier.',
        verify_script: '#!/bin/bash\nset -u\n[ -d /srv/project ] || { echo "Le répertoire /srv/project n\'existe pas encore." >&2; exit 1; }\ngrep -qx hello /srv/project/README 2>/dev/null || { echo "/srv/project/README doit contenir le mot hello." >&2; exit 1; }\nexit 0'
      },
      {
        title: 'Quiz sur les permissions',
        step_type: 'quiz',
        show_immediate_feedback: true,
        text_content: 'Répondez à ces questions sur la sortie de `ls -l`.',
        questions: [
          {
            order: 1,
            question_text: 'Avec `-rw-r----- 1 root adm`, qui peut lire le fichier ?',
            question_type: 'multi_answer',
            options: '["root", "les membres de adm", "tout le monde"]',
            correct_answer: '[0,1]',
            explanation: 'Le propriétaire (root) a rw-, le groupe (adm) a r--, les autres ont ---.',
            points: 1
          },
          {
            order: 2,
            question_text: 'Quelle commande modifie les permissions d\'un fichier ?',
            question_type: 'multiple_choice',
            options: '["chown", "chmod", "umask"]',
            correct_answer: '1',
            explanation: 'chmod modifie les droits ; chown modifie le propriétaire.',
            points: 1
          }
        ]
      },
      {
        title: 'Trouver le drapeau caché',
        step_type: 'flag',
        text_content: 'Un drapeau est caché dans un fichier dont le nom commence par un point, quelque part sous `/opt/vault`. Trouvez-le, lisez-le et collez-le ci-dessous.',
        hint_content: '### Indice 1\n`ls` masque les fichiers dont le nom commence par un point.\n\n### Indice 2\n`ls -la /opt/vault` les affiche ; il ne reste qu\'à faire `cat` sur le fichier.',
        background_script: '#!/bin/bash\nFLAG="$OCF_FLAG_CURRENT"\nunset OCF_FLAG_CURRENT\nmkdir -p /opt/vault\necho "$FLAG" > /opt/vault/.secret\nchmod 600 /opt/vault/.secret'
      }
    ]
  }
}

/** The English example, as the end-to-end spec imports it. */
export const EXAMPLE_SCENARIO = EXAMPLE_SCENARIOS.en

function catalogSection(text: PromptText, catalog?: ScenarioAiCatalog | null): string {
  const lines = [text.catalogHeading]
  if (catalog?.distributions.length) {
    lines.push(text.distributions)
    for (const d of catalog.distributions) {
      const extras = [
        d.os_type && `os_type "${d.os_type}"`,
        d.min_size_key && text.minimumSize(d.min_size_key),
        d.supported_features?.length && `${text.featuresWord}: ${d.supported_features.join(', ')}`
      ].filter(Boolean).join('; ')
      lines.push(`- "${d.name}"${d.description ? `: ${d.description}` : ''}${extras ? ` (${extras})` : ''}`)
    }
  } else {
    lines.push(text.noDistributions)
  }
  if (catalog?.sizes.length) {
    lines.push(text.sizes)
    for (const s of catalog.sizes) {
      const specs = [s.memory && `${s.memory} ${text.ram}`, s.disk && `${s.disk} ${text.disk}`].filter(Boolean).join(', ')
      lines.push(`- "${s.key}"${s.name ? ` ${s.name}` : ''}${specs ? ` (${specs})` : ''}`)
    }
  } else {
    lines.push(text.noSizes)
  }
  if (catalog?.features?.length) {
    lines.push(text.features)
    for (const f of catalog.features) {
      const extras = [
        f.min_size_key && text.minimumSize(f.min_size_key),
        f.always_available && text.worksEverywhere
      ].filter(Boolean).join('; ')
      const about = [f.name, f.description].filter(Boolean).join(': ')
      lines.push(`- "${f.key}"${about ? ` ${about}` : ''}${extras ? ` (${extras})` : ''}`)
    }
  } else {
    lines.push(text.noFeatures)
  }
  return lines.join('\n')
}

/**
 * The prompt that asks an assistant to write a new scenario from the teacher's
 * description. `promptLanguage` is the language of the instructions; the
 * brief's own `language` is the language of the scenario's content.
 */
export function buildCreatePrompt(brief: ScenarioAiBrief, catalog: ScenarioAiCatalog | null | undefined, promptLanguage: ScenarioAiLanguage, options: PromptOptions = {}): string {
  const text = PROMPT_TEXT[promptLanguage]
  const types = brief.stepTypes.length ? brief.stepTypes : SCENARIO_AI_STEP_TYPES
  return [
    text.createRole,
    `${text.labHeading}

${brief.description.trim()}

${text.labLines(text.languageNames[brief.language], brief.language, brief.level, brief.stepCount, types.join(', '))}`,
    text.contract(options.effects ?? false, options.multiMachine ?? false),
    text.rules(options.multiMachine ?? false),
    catalogSection(text, catalog),
    `${text.exampleHeading}

\`\`\`json
${JSON.stringify(EXAMPLE_SCENARIOS[brief.language], null, 2)}
\`\`\``,
    `${text.answerHeading}

${text.createAnswer} ${text.answerFormat}`
  ].join('\n\n')
}

/** The prompt that asks an assistant to change an existing scenario, given as its JSON export. */
export function buildImprovePrompt(instruction: string, scenario: unknown, catalog: ScenarioAiCatalog | null | undefined, promptLanguage: ScenarioAiLanguage, options: PromptOptions = {}): string {
  const text = PROMPT_TEXT[promptLanguage]
  return [
    text.improveRole,
    `${text.changeHeading}

${instruction.trim()}

${text.changeRules}`,
    text.contract(options.effects ?? false, options.multiMachine ?? false),
    text.rules(options.multiMachine ?? false),
    catalogSection(text, catalog),
    `${text.currentHeading}

\`\`\`json
${JSON.stringify(scenario, null, 2)}
\`\`\``,
    `${text.answerHeading}

${text.improveAnswer} ${text.answerFormat}`
  ].join('\n\n')
}

/**
 * The follow-up that hands the importer's refusals back to the assistant.
 * The problems themselves stay as the server wrote them: they name fields.
 */
export function buildFixPrompt(problems: string[], promptLanguage: ScenarioAiLanguage): string {
  const text = PROMPT_TEXT[promptLanguage]
  return [
    text.fixIntro,
    problems.map(p => `- ${p}`).join('\n'),
    `${text.fixOutro} ${text.answerFormat}`
  ].join('\n\n')
}

export type JsonExtraction =
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; reason: 'empty' | 'no_object' | 'invalid'; detail?: string }

/**
 * Finds the scenario in an assistant's answer. Assistants wrap JSON in prose
 * and code fences however they are asked, so this takes the first balanced
 * {...} — after a ```json fence when there is one, since the prose or a bash
 * block before it may hold braces of its own.
 *
 * The fence's closing ``` is never searched for: the scenario's own markdown
 * holds ``` inside its strings (```{{exec}} blocks), and the brace scanner
 * already knows where the object ends.
 */
export function extractJsonObject(text: string): JsonExtraction {
  if (!text.trim()) return { ok: false, reason: 'empty' }
  const fence = /```json[^\n]*\n/i.exec(text)
  const candidate = firstBalancedObject(fence ? text.slice(fence.index + fence[0].length) : text)
  if (candidate === null) return { ok: false, reason: 'no_object' }
  try {
    const value = JSON.parse(candidate)
    if (!value || typeof value !== 'object' || Array.isArray(value)) return { ok: false, reason: 'no_object' }
    return { ok: true, value }
  } catch (err) {
    return { ok: false, reason: 'invalid', detail: err instanceof Error ? err.message : String(err) }
  }
}

// The text from the first "{" to the brace that closes it, skipping braces
// inside strings. An unclosed object returns the rest of the text so that
// JSON.parse reports where it is cut, rather than "no JSON found".
function firstBalancedObject(text: string): string | null {
  const start = text.indexOf('{')
  if (start === -1) return null
  let depth = 0
  let inString = false
  for (let i = start; i < text.length; i++) {
    const c = text[i]
    if (inString) {
      if (c === '\\') i++
      else if (c === '"') inString = false
    } else if (c === '"') inString = true
    else if (c === '{') depth++
    else if (c === '}' && --depth === 0) return text.slice(start, i + 1)
  }
  return text.slice(start)
}

export interface ScenarioChangeSummary {
  stepsBefore: number
  stepsAfter: number
  addedSteps: string[]
  removedSteps: string[]
  titleChanged: boolean
}

type StepsCarrier = { title?: unknown; steps?: Array<{ title?: unknown }> }

/** What an improved scenario changes at a glance: the step count, steps added and removed by title, and whether the title moved. */
export function summarizeScenarioChanges(before: StepsCarrier, after: StepsCarrier): ScenarioChangeSummary {
  const titles = (s: StepsCarrier) => (Array.isArray(s.steps) ? s.steps : []).map(step => String(step?.title ?? ''))
  const was = titles(before)
  const now = titles(after)
  return {
    stepsBefore: was.length,
    stepsAfter: now.length,
    addedSteps: now.filter(t => !was.includes(t)),
    removedSteps: was.filter(t => !now.includes(t)),
    titleChanged: String(before.title ?? '').trim() !== String(after.title ?? '').trim()
  }
}
