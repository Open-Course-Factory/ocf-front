/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * Copyright (c) - All Rights Reserved.
 *
 * See the LICENSE file for more information.
 */

export const helpEn = {
  help: {
    title: "Help & Documentation",
    subtitle: "Everything you need to get started and make the most of the platform",
    backToHome: "Back to home",
    backToApp: "Back to application",

    contact: {
      title: "Need help?",
      text: "If you can't find what you're looking for, don't hesitate to contact us at"
    },

    sections: {
      terminals: {
        title: "🖥️ Terminals",
        description: "Learn how to create and manage your terminal sessions",
        gettingStarted: "Getting Started",
        managingSessions: "Managing Sessions",
        troubleshooting: "Troubleshooting",
        sshKeys: "SSH Key Management"
      },
      courses: {
        title: "📚 Courses",
        description: "Master the course creation and management system",
        structure: "Course Structure",
        content: "Content Creation"
      },
      account: {
        title: "👤 Account Management",
        description: "Manage your subscription, billing and account settings",
        subscription: "Subscription & Plans",
        billing: "Billing & Payments",
        rolesAndPermissions: "Roles & Permissions",
        permissionsReference: "API Permissions Reference",
        settings: "Settings & Preferences",
        themes: "Dark Mode & Themes"
      },
      scenarios: {
        title: "🎯 Interactive Labs",
        description: "Learn how to use and create step-by-step interactive lab exercises",
        gettingStarted: "Getting Started with Labs",
        creation: "Creating Labs"
      },
      organizations: {
        title: "🏢 Organizations & Groups",
        description: "Manage organizations, groups, bulk imports and licenses",
        overview: "Organizations Overview",
        groups: "Group Management",
        bulkImport: "Bulk Import",
        bulkLicenses: "Bulk Licenses"
      }
    },


    terminals: {
      gettingStarted: {
        title: "Getting started with terminals",
        intro: "A Labinux machine is a real Linux machine that opens in your browser. Nothing to install: pick a system, a size, click Start, and you are at a shell prompt about thirty seconds later.",
        what: {
          title: "What you get",
          description: "Each session is an isolated container with its own disk, its own root account and, if your plan allows it, its own internet access. It lives for a fixed duration shown as a countdown in the session header, then it is stopped and its resources are freed."
        },
        open: {
          title: "Open My machines",
          description: "In the left menu, open Machines and click My machines. Your running and paused machines are at the top. Below, you choose a machine to start: its settings show beside the list. On a phone, the two parts are in two tabs, and the settings open when you tap a machine.",
          button: "Open My machines",
          shot: "My machines: the running and paused machines, then the blank systems and the ready-made machines, with the settings of the chosen machine on the right."
        },
        environment: {
          title: "1. Choose a machine",
          description: "The blank systems are the distributions available to you, such as Alpine, Debian or Ubuntu. The ready-made machines come with their software installed. Search for a machine by name, or show one type of machine with the filters.",
          dedicated: "\"Dedicated to this server\" marks a system that only exists on one server; it behaves exactly like the others."
        },
        size: {
          title: "2. Choose a size",
          description: "For a blank system, you choose the size, from XS to XL. Its vCPU and memory show under the sizes. The size recommended for the system is already selected when you can start it, otherwise the largest one you can start is. A ready-made machine comes with its size.",
          budget: "At the top of the page, you read the vCPU and memory you have left. The ×n under each size is how many machines of that size you can still launch. Your plan gives you a shared budget of CPU and memory, not a fixed number of machines: a big machine uses the budget of several small ones.",
          locked: "A padlock on a size means your plan does not include it. You can still click it to read its specs, and the Unlock more power link takes you to the plans page.",
          seat: "If you use a seat assigned by your organisation or your class, the sizes your plan does not cover are simply not shown.",
          useCases: {
            title: "What each size is for",
            xs: "XS — light practice, basic command line",
            s: "S — standard exercises",
            m: "M — a development environment",
            l: "L — several services, Docker",
            xl: "XL — heavy workloads, clusters"
          }
        },
        features: {
          title: "3. Additional options",
          description: "Some systems offer extra features, for example Docker. They are in the Advanced options. The ones you cannot tick say why: your plan does not include them, or they need a bigger size."
        },
        advanced: {
          title: "4. Advanced options (optional)",
          description: "The Advanced options are folded. A line under their title reminds you of the current choices, for example \"With internet · work erased at the end\". You can start a machine without ever opening them. Inside:",
          name: "Machine name — how the machine appears in your list. Left empty, it becomes system-size-date, for example debian-m-260918.",
          hostname: "Hostname — the name shown in the prompt (root{'@'}hostname). Lowercase letters, digits and hyphens.",
          exerciseRef: "Exercise reference — a free tag such as \"Lab 3 - Docker basics\", kept with the session and visible in your command history exports.",
          packages: "Startup packages — a comma-separated list installed when the terminal starts, on top of what the image already has. It needs internet access to be on.",
          network: "Internet access — On or Off. It is On by default when your plan includes it; without it the terminal cannot download packages or clone repositories. When your plan does not include it the choice is locked on Off.",
          persistence: "Save my work between sessions — shown only if your plan allows persistent sessions. Discard when done: the container is removed shortly after it stops. Keep my work: the disk is preserved so you can resume the session later."
        },
        create: {
          title: "5. Start the machine",
          description: "Click Start. The machine appears at the top of the page, in preparation, then opens by itself once it is ready.",
          recording: "The very first time you start a machine, a Command recording dialog explains that the commands you type are recorded, that trainers and administrators can read them, and that you can export or delete this history at any time. Do not type passwords or tokens in a terminal. Click I understand: the dialog does not come back."
        },
        session: {
          title: "The session view",
          description: "This is where you work. The terminal takes the whole width; click in it and type.",
          shot: "A running session: the recording banner, the header with the connection status, the internet indicator, the remaining time and the Destroy button, then the command history panel.",
          header: "The header shows the session name, the connection status (Connected, Connecting, Disconnected), a globe when internet access is on, a Ports chip on sessions with internet access (see the Public URL for a port page), and the time left.",
          banner: "The blue banner reminds you that commands are recorded; Learn more opens the privacy policy. Got it hides it for good.",
          stop: "Stop — only on sessions created with Keep my work. It stops the container and keeps its disk; you resume it later from My machines.",
          destroy: "Destroy — ends the session for good. The container, its disk and its command history are deleted after a confirmation.",
          history: "Command history — the panel under the terminal lists what you typed, as it is recorded. It stays readable after the session ends."
        },
        expiry: {
          title: "When time runs out",
          description: "The countdown in the header turns from blue to orange to red, and a notification warns you three times:",
          tenMin: "10 minutes left — informational.",
          fiveMin: "5 minutes left — save your work.",
          oneMin: "Less than a minute left.",
          ended: "When the session has expired, the terminal is replaced by a message and the command history stays available below it. Start a new machine from Machines › My machines."
        },
        nextSteps: {
          managing: "See your sessions, resume, stop and destroy them, and read your usage.",
          troubleshooting: "What to do when a session will not start or the terminal stays black.",
          scenarios: "Guided, step-by-step exercises on top of a terminal."
        }
      },

      managingSessions: {
        title: "Managing your sessions",
        intro: "The My machines page shows your running and paused machines: you can open, resume, pause or delete them. The History page lists every session you own, ended or not, with the less common actions: rename, share, hide.",
        list: {
          title: "The History page",
          description: "Open Machines › History. Running and paused machines come first, then the ended ones, newest to oldest. Search for a machine by name, or show one state with the filters.",
          shot: "The history: each row gives a machine's state, name, system, size and dates, with its actions on the right.",
          sync: "Manage the list › Sync everything asks the server for the real state of every machine and updates the list. Use it when a row looks wrong.",
          newSession: "Start a machine opens the My machines page.",
          hide: "Manage the list › Hide the ended ones takes them off the page; Show the hidden ones brings them back. Hiding deletes nothing.",
          classView: "If you manage a class, choose it in the My machines selector to see your learners' machines. That view is read-only; supervision happens from the class page."
        },
        card: {
          title: "What a row shows",
          description: "Each row is one machine. From left to right:",
          name: "Its name. To change it, open the ⋮ menu and click Rename.",
          meta: "Its system, its size (XS…XL), the word internet when it has access, when it was started, and when it will be erased or paused.",
          state: "Its state: Running, Paused or Ended. A paused machine also shows how long until it is deleted with its disk.",
          actions: {
            title: "The actions",
            open: "Open — go back into the machine, with the command history. For an ended machine, See the commands shows what you typed in it.",
            popup: "⋮ › Open in a new window — the terminal alone, in its own window. Running machines only.",
            resume: "Resume — restart a paused machine, disk and history intact. It needs room in your budget: if your running machines already use it all, stop one first.",
            stop: "⋮ › Pause — stop a machine and keep its disk. It only shows when the machine keeps your work. For a lab, ⋮ › Stop the lab deletes its machines after a confirmation; you can resume it at the same step later, except for a crash-trap lab or a preview.",
            destroy: "⋮ › Delete — destroy the machine after a confirmation. The disk and the command history are lost.",
            more: "⋮ › Copy the link, Copy the code to embed it (to place the terminal in a page of yours) and Sync, for a running machine; Hide, for an ended one."
          }
        },
        lifecycle: {
          title: "Ephemeral or persistent",
          description: "The choice is made when you start the machine, in Advanced options › Save my work between sessions, and it decides what Stop means.",
          ephemeral: "Ephemeral (Discard when done) — the default. The container is removed shortly after the session ends, whether you destroyed it or it expired. Nothing is kept except the command history.",
          persistent: "Persistent (Keep my work) — needs a plan that allows it. Pausing keeps the disk and frees the machine's CPU and memory from your budget. Resume brings the same machine back with your files, as long as your budget has room for it. The row says how long until the machine is deleted if you do not resume it.",
          expired: "Both modes have a time limit, with warnings at 10, 5 and 1 minutes. When it is reached, an ephemeral machine is erased and only its command history remains; a persistent one is paused, its disk kept."
        },
        usage: {
          title: "The My usage panel",
          description: "On your subscription page, the My usage block shows what your plan gives you and what is left. The refresh icon reloads it.",
          plan: "Plan — the name of the plan in effect and where it comes from: personal, or provided by your organisation.",
          capacity: "Capacity — the total CPU and RAM of the plan, and the maximum duration of a session.",
          remaining: "Remaining capacity — the same budget expressed in sessions, for example \"≈ 1 XL or 2 L or 4 M\". Every running session, whatever its size, is taken from this one shared budget; a stopped session takes nothing from it. If it reads No capacity left, stop or destroy a running session to free some.",
          bars: "CPU and RAM bars — used versus total. Below, every machine with its size and a label: Uses quota for a running machine, Paused — not using quota (disk kept) for a stopped one.",
          composer: "The same information appears in short form on the My machines page: the vCPU and memory left at the top, and the ×n under each size. If capacity cannot be computed right now, the page says so rather than showing a wrong number; you can still start a machine."
        },
        history: {
          title: "Command history",
          description: "Everything you type in a terminal is recorded: for security, and so a trainer can follow your work. The Command history panel, under the terminal in the session view, is your copy of it.",
          filter: "Filter the list, sort newest or oldest first, click a command to paste it back into a running terminal, or copy it to the clipboard.",
          export: "Export as CSV or Export as JSON downloads the history of the session; the exercise reference you gave in Advanced options is included.",
          delete: "Delete all removes the recorded commands of the session after a confirmation. This cannot be undone."
        },
        nextSteps: {
          gettingStarted: "Start a machine: system, size, options.",
          troubleshooting: "A session that will not start, a black terminal, a greyed button.",
          scenarios: "Launch a guided exercise on top of a terminal."
        }
      },

      troubleshooting: {
        title: "Terminal troubleshooting",
        intro: "The most common problems, what they mean, and what to do. Each item names the exact message or state you see on screen.",
        cannotCreate: {
          title: "The session will not start",
          budget: {
            title: "\"You've reached your plan's session limit\"",
            description: "Your running sessions already use the whole CPU and RAM budget of your plan. The message tells you what you can still launch, if anything. Stop or destroy a session from My machines, or pick a smaller size. Remember that a persistent session in the Stopped state does not count."
          },
          locked: {
            title: "A size or an option shows a padlock",
            description: "It is not included in your plan, or the environment needs a bigger size. Hover the pill or the chip for the reason. On a personal plan, Unlock more power leads to the plans page; on a seat provided by an organisation, ask the person who manages your class or organisation."
          },
          capacity: {
            title: "\"Server at capacity\" or \"Tight capacity — launch not guaranteed\"",
            description: "The terminal server itself is short of resources; it is not about your plan. The capacity badge at the top right of the composer turns orange or red. Try again in a few minutes or choose a smaller size."
          },
          offline: {
            title: "\"Server … is offline\" or \"No environments available\"",
            description: "The server hosting the environments does not answer. Click Retry in the composer; if the list stays empty, contact your administrator."
          },
          persistence: {
            title: "\"Persistent sessions are not available on your current plan\"",
            description: "Choose Discard when done in Advanced options, or move to a plan that allows persistent sessions."
          }
        },
        blackScreen: {
          title: "The terminal stays black or says Disconnected",
          description: "The session exists but the browser cannot keep its connection to it.",
          steps: {
            reconnect: "Click Reconnect in the terminal header; if the status goes back to Connected, you are done.",
            blockers: "Disable ad blockers or privacy extensions for this site: they can cut the WebSocket the terminal relies on.",
            reload: "Reload the page. Your session is unchanged: it lives on the server, not in the tab.",
            expired: "Check the countdown. A session past its time shows \"This session has expired\" instead of a prompt; start a new one."
          }
        },
        keyboard: {
          title: "Typing does nothing or produces the wrong characters",
          description: "Click inside the black area first: the terminal only receives keys when it has the focus. If it still ignores you, check that the header reads Connected, and reload the page if it does not."
        },
        shell: {
          title: "\"The terminal shell could not start\"",
          description: "The container image lacks the shell the platform expects, or it is not executable. This is an image problem, not yours: report it to your administrator with the environment name."
        },
        stopGreyed: {
          title: "The Stop button is greyed",
          description: "The session is ephemeral: there is no disk to keep, so Stop makes no sense. Use Destroy (the trash icon) to end it. To be able to stop and resume, create your next session with Keep my work in Advanced options. On a lab run's page Stop is not greyed: it deletes the environment after a confirmation, and the run can be rebuilt at its step later, or ends for a crash-trap or preview run."
        },
        packages: {
          title: "Startup packages are ignored or the field is locked",
          description: "Installing packages needs internet access. Set Internet access to Allow internet in Advanced options; if that choice is locked, your plan does not include it."
        },
        wrongState: {
          title: "A card shows the wrong state",
          description: "The list is a cached view. On the History page, click Manage the list then Sync everything, or Sync in the ⋮ menu of the machine, to fetch the real state from the terminal server."
        },
        support: {
          title: "Asking for help",
          description: "If none of this works, use the Feedback button at the top right of the application, or contact your trainer or administrator. Give them:",
          items: {
            session: "the session ID shown under the terminal (Session: …),",
            when: "what you did and the exact message on screen,",
            browser: "your browser and operating system."
          }
        },
        nextSteps: {
          gettingStarted: "How a session is created, step by step.",
          managing: "The My machines and History pages, and the My usage panel."
        }
      },

      sshKeys: {
        title: "SSH keys and terminal access key",
        intro: "Terminal sessions need no key from you: they open in the browser and your access key is created with your account. This page explains the two key-related settings you may still meet.",
        terminalKey: {
          title: "Your terminal access key",
          description: "The platform identifies you to the terminal server with an access key. It is generated automatically when your account is created (and again, if it is missing, when a trainer launches a lab for your class). You never have to type it.",
          page: "Settings › Terminal access keys shows the key's name, status and creation date. Regenerate key replaces it after a confirmation; only do it if an administrator asks you to, or if the page says No terminal key found."
        },
        sshKeys: {
          title: "SSH keys",
          description: "Settings › SSH keys stores private SSH keys under a name. They are not used to open terminal sessions on the platform. The page only exists when your administrator has enabled the feature.",
          shot: "The SSH keys settings page, empty, with the Add an SSH key button.",
          add: "Add an SSH key — give it a name and paste the private key (the text starting with -----BEGIN OPENSSH PRIVATE KEY-----). It is encrypted before being stored; the platform never shows it again.",
          edit: "The pencil renames a key; you cannot change its content, add a new one instead.",
          delete: "The trash deletes a key after a confirmation."
        },
        nextSteps: {
          gettingStarted: "Create your first session, no key required.",
          settings: "The other settings pages: navigation, language, interface, notifications, security."
        }
      }
    },

    courses: {
      structure: {
        title: "Course Structure",
        intro: "Understanding the hierarchical organization of educational content in Labinux",

        hierarchy: {
          title: "Content Hierarchy",
          description: "Labinux uses a four-level hierarchical structure for organizing educational content:",
          levels: {
            course: {
              title: "Course",
              description: "Top level - A complete learning domain",
              example1: "Python Programming",
              example2: "Linux Administration",
              example3: "Database Fundamentals"
            },
            chapter: {
              title: "Chapter",
              description: "Second level - Major thematic division",
              example1: "Variables and Data Types",
              example2: "User and Permission Management",
              example3: "Introduction to SQL"
            },
            section: {
              title: "Section",
              description: "Third level - Specific sub-topic",
              example1: "Lists and Tuples",
              example2: "sudo and sudoers",
              example3: "SELECT and WHERE"
            },
            page: {
              title: "Page",
              description: "Fourth level - Content unit (text, exercises, media)",
              example1: "Practical Exercise: Manipulate Lists",
              example2: "Theoretical Lesson: Group Permissions",
              example3: "Tutorial: Your First Query"
            }
          }
        },

        creation: {
          title: "Creation and Organization",
          description: "Each level can be created and managed independently while maintaining the hierarchy:",
          step1: {
            title: "Create a course",
            description: "Define the general framework of your teaching.",
            button: "Manage Courses"
          },
          step2: {
            title: "Add chapters",
            description: "Structure the course into major thematic blocks.",
            button: "Manage Chapters"
          },
          step3: {
            title: "Divide into sections",
            description: "Refine each chapter with specific sub-topics.",
            button: "Manage Sections"
          },
          step4: {
            title: "Create content pages",
            description: "Add lessons, exercises and practical activities.",
            button: "Manage Pages"
          }
        },

        organization: {
          title: "Best Practices for Organization",
          description: "Follow these recommendations for effective structure:",
          tips: {
            tip1: {
              title: "Clear Objectives",
              description: "Each level should have a well-defined educational objective."
            },
            tip2: {
              title: "Logical Progression",
              description: "Organize content from simple to complex, with natural transitions."
            },
            tip3: {
              title: "Content Balance",
              description: "Avoid chapters or sections that are too long or too short."
            },
            tip4: {
              title: "Consistent Naming",
              description: "Use a uniform naming convention across all courses."
            }
          },
          structuring: {
            title: "Structuring tips:",
            tip1: {
              title: "Appropriate Granularity",
              description: "A page should cover a single concept or exercise. If content becomes too long, consider splitting it into multiple pages."
            },
            tip2: {
              title: "Modularity",
              description: "Design reusable sections that can be referenced or reused in multiple courses."
            },
            tip3: {
              title: "Multiple Paths",
              description: "Consider that learners might not follow a strictly linear path. Create logical links between related topics."
            }
          }
        },

        relationships: {
          title: "Relationships and Dependencies",
          description: "Understanding how different elements interact:",
          strict: {
            title: "Strict Hierarchy",
            description: "A page must belong to a section, which must belong to a chapter, which must belong to a course. This hierarchy cannot be bypassed."
          },
          reuse: {
            title: "Possible Reuse",
            description: "Sections and pages can be reused across different chapters or courses, promoting modular content."
          },
          sharing: {
            title: "Cross-Course Sharing",
            description: "Some resources (images, videos, documents) can be shared across multiple courses to avoid duplication."
          }
        },

        evolution: {
          title: "Structure Evolution",
          notice: "<strong>Important Note:</strong> The structure and functionalities described in this documentation represent an initial vision. The course conception system is under active development.",
          documentation: "This documentation will be updated as new features are implemented."
        },

        nextSteps: {
          content: {
            title: "Content Creation",
            description: "Learn how to write and structure educational content"
          },
          collaboration: {
            title: "Collaboration (Coming Soon)",
            description: "Team collaboration features for courses"
          }
        }
      },

      content: {
        title: "Content Creation",
        intro: "Guide for effectively writing and structuring educational content",

        types: {
          title: "Content Types",
          description: "Labinux supports different types of educational content to adapt to your teaching methods and learning needs.",
          theoretical: {
            title: "Theoretical Lessons",
            description: "Explanatory content with text, images, and diagrams. Ideal for presenting fundamental concepts and notions.",
            tag1: "📝 Rich Text",
            tag2: "🖼️ Images",
            tag3: "📊 Diagrams"
          },
          practical: {
            title: "Practical Exercises",
            description: "Hands-on activities with instructions and resources. Allows learners to apply knowledge in practice.",
            tag1: "⚡ Interactive",
            tag2: "🎯 Guided",
            tag3: "💻 Terminal"
          },
          assessments: {
            title: "Assessments",
            description: "Knowledge tests and skills evaluations. Measures progress and validates learning.",
            tag1: "✅ MCQ",
            tag2: "📝 Open Questions",
            tag3: "📊 Scoring"
          },
          resources: {
            title: "Resources",
            description: "Links, documents, and supplementary references. Enriches learning with external content.",
            tag1: "🔗 Links",
            tag2: "📄 Documents",
            tag3: "🎥 Media"
          }
        },

        tools: {
          title: "Creation Tools",
          description: "The platform provides several tools to create rich and engaging content.",
          richEditor: {
            title: "Rich Text Editor",
            description: "WYSIWYG interface for text content formatting. Supports formatting, lists, links, and media insertion.",
            feature1: "Text formatting (bold, italic, colors)",
            feature2: "Bulleted and numbered lists",
            feature3: "Image and link insertion",
            feature4: "Code blocks with syntax highlighting"
          },
          terminalIntegration: {
            title: "Terminal Integration",
            description: "Direct connection with terminal sessions for practical exercises. Allows learners to practice in a real environment.",
            feature1: "Direct access to terminals from pages",
            feature2: "Step-by-step guided exercises",
            feature3: "Automatic command validation",
            feature4: "Preconfigured environments"
          },
          interactiveModules: {
            title: "Interactive Modules",
            description: "Creation of advanced interactive content with widgets, simulations, and gamified elements.",
            badge: "Coming Soon"
          }
        },

        principles: {
          title: "Pedagogical Principles",
          description: "Apply these principles to create pedagogically effective content:",
          clearObjectives: {
            title: "Clear Learning Objectives",
            description: "Explicitly define what the learner will be able to do after completing each page or section.",
            exampleLabel: "Example:",
            exampleText: "\"At the end of this lesson, you will know how to create and manipulate variables in Python.\""
          },
          gradualProgression: {
            title: "Gradual Progression",
            description: "Introduce concepts progressively, building on previously acquired knowledge.",
            exampleLabel: "Example:",
            exampleText: "Variables → Types → Operations → Functions"
          },
          activeLearning: {
            title: "Active Learning",
            description: "Alternate theory and practice. Offer regular exercises to anchor knowledge.",
            exampleLabel: "Recommended Ratio:",
            exampleText: "30% theory, 70% practice"
          },
          immediateFeedback: {
            title: "Immediate Feedback",
            description: "Provide quick feedback on exercises and assessments to maintain engagement.",
            exampleLabel: "Methods:",
            exampleText: "Automatic corrections, detailed explanations"
          }
        },

        writingTips: {
          title: "Writing Tips",
          description: "Optimize the quality and effectiveness of your content with these recommendations:",
          languageStyle: {
            title: "Language and Style",
            tip1: "Use clear and accessible language",
            tip2: "Avoid technical jargon without explanation",
            tip3: "Favor short and direct sentences",
            tip4: "Adopt a kind and encouraging tone"
          },
          visualStructure: {
            title: "Visual Structure",
            tip1: "Use explicit titles and subtitles",
            tip2: "Aerate text with short paragraphs",
            tip3: "Highlight important points",
            tip4: "Add visual elements (images, diagrams)"
          },
          validationExamples: {
            title: "Validation and Examples",
            tip1: "Illustrate each concept with concrete examples",
            tip2: "Offer real use cases",
            tip3: "Include counter-examples to avoid errors",
            tip4: "Test your exercises before publication"
          },
          audienceAdaptation: {
            title: "Audience Adaptation",
            tip1: "Adapt the level of detail to the target audience",
            tip2: "Offer differentiated paths if necessary",
            tip3: "Include clearly defined prerequisites",
            tip4: "Anticipate common difficulties"
          }
        },

        workflow: {
          title: "Creation Workflow",
          description: "Follow this process to create quality content efficiently:",
          step1: {
            title: "Planning",
            description: "Define objectives, target audience, and general structure"
          },
          step2: {
            title: "Writing",
            description: "Create content following pedagogical principles"
          },
          step3: {
            title: "Revision",
            description: "Proofread, correct, and optimize content"
          },
          step4: {
            title: "Testing",
            description: "Test exercises and validate consistency"
          },
          step5: {
            title: "Publication",
            description: "Publish and collect feedback for improvement"
          }
        },

        futureFeatures: {
          title: "Upcoming Features",
          description: "Content creation tools are under active development. Here's an overview of planned features:",
          soon: {
            title: "Coming Soon",
            feature1: "Predefined page templates",
            feature2: "Shared resource library",
            feature3: "Advanced markdown editor"
          },
          future: {
            title: "In Development",
            feature1: "Version system and collaboration",
            feature2: "Analytics and engagement metrics",
            feature3: "Content import/export"
          }
        },

        resources: {
          title: "Useful Resources",
          structure: {
            title: "Course Structure",
            description: "Understanding the hierarchical organization of content"
          },
          pageManagement: {
            title: "Page Management",
            description: "Access the creation and editing interface"
          },
          advancedGuide: {
            title: "Advanced Guide (Coming Soon)",
            description: "Advanced content creation techniques"
          }
        }
      }
    },

    account: {
      subscription: {
        title: "Subscription and plans",
        intro: "What each plan includes, how to subscribe, change plan or cancel, and how to read your subscription dashboard.",

        catalogue: {
          title: "The plans",
          description: "Four plans cover every use, from a first look to a whole school. They differ by terminal capacity (the machine sizes you can run at the same time), maximum session length, data persistence and network access.",
          ttc: "Prices shown in the app and on the Pricing page of labinux.com include VAT. When in doubt, the Pricing page of labinux.com is the reference.",
          discovery: {
            title: "Discovery",
            price: "Free",
            description: "One ephemeral XS machine, one-hour sessions, 7 days of command history, no network access. No credit card required."
          },
          solo: {
            title: "Solo",
            price: "€11.90 / month, VAT included",
            description: "To learn and prepare your material: 1 XL or 1 L or 3 M at once, sessions up to 8 h, Internet access, persistent machines (5 GB), 90 days of command history."
          },
          trainer: {
            title: "Trainer",
            price: "€19.90 / month, VAT included",
            description: "To run training sessions: the same machines as Solo, 20 GB of persistence, 365 days of command history, classes and session supervision. Learner seats are bought separately, per day or per month."
          },
          school: {
            title: "Schools and training organisations",
            price: "On quote",
            description: "Negotiated capacity and pricing, licenses assigned to your learners by an administrator, invoicing on quote. Contact us from the Pricing page of labinux.com."
          },
          screenshot: "The Available plans page, with the active plan marked by the “Current” badge."
        },

        whereToFind: {
          title: "Where to find these pages",
          description: "Click your initials at the top right, then My profile: the My account menu opens. Under Subscription, it holds:",
          dashboard: "My subscription: your plan and its state, what you use right now, your latest invoices.",
          plans: "Plans: the plans, as cards or side by side, to subscribe or change plan.",
          licenses: "Places for your learners: your purchases of places and the button to buy some (Trainer plan)."
        },

        subscribe: {
          title: "Subscribing",
          description: "From Available plans, pick the grid view or the comparison table (capacity, session duration, storage, network, supervision, command history), then click the button on the plan you want.",
          free: {
            title: "Discovery plan",
            description: "It activates immediately, with no payment and no card. You land on your dashboard with the plan active."
          },
          paid: {
            title: "Paid plan",
            description: "A dialog sums up the plan and its price including VAT, offers an optional coupon code and asks you to tick the waiver of the 14-day right of withdrawal (the service starts right away). You are then sent to Stripe's secure payment page; when it completes you are back in the app with the subscription active. If you cancel on Stripe, you return to a page that offers to retry."
          },
          emailVerified: "A paid plan requires a verified email address. If yours is not verified yet, the plan button sends you to the verification step."
        },

        changePlan: {
          title: "Changing plan",
          description: "The button on each card tells you the direction of the change: Upgrade or Downgrade.",
          upgrade: {
            title: "From one paid plan to another",
            description: "A confirmation states that the difference is charged immediately, prorated for the current period. The new plan applies at once, without going through Stripe again."
          },
          fromFree: {
            title: "From Discovery to a paid plan",
            description: "This is a new subscription: you go through the payment dialog described above, and the free plan is replaced once payment completes."
          },
          toFree: {
            title: "From a paid plan to Discovery",
            description: "After confirmation, the current subscription is cancelled immediately and the Discovery plan is activated. You are no longer billed."
          }
        },

        dashboard: {
          title: "The My subscription dashboard",
          description: "The Your active subscription card shows what is powering your terminals right now:",
          plan: "The plan name and its type: Personal subscription, Assigned license or Organization.",
          source: "The source (who pays) and, for an assigned license, the person who provided it.",
          priority: "The plan priority. If you hold several subscriptions, the one with the highest priority is active; when it expires, the next one takes over automatically.",
          features: "Key features: capacity expressed in machine sizes (for instance “1 XL or 1 L or 3 M”), session duration, storage, network access.",
          billing: "The next billing date, or the end-of-access date when a cancellation is scheduled.",
          actions: "For a paid personal subscription, the Manage subscription (Stripe portal), Change plan, Cancel and Reactivate buttons.",
          screenshot: "The dashboard of a trainer whose plan is provided by her organisation."
        },

        usage: {
          title: "My usage",
          description: "Below the card, the My usage panel expands to show your consumption in real time:",
          plan: "The plan that applies and its source (personal, or provided by your organisation).",
          capacity: "The plan capacity and the remaining capacity, expressed as the machine sizes you can still start (“≈ 1 L or 2 M”).",
          bars: "Two bars, CPU and RAM: what your running machines take out of the plan budget. Paused machines take nothing.",
          sessions: "The list of your machines: name, size, vCPU and memory, whether it uses the quota (running) or not (paused, disk kept), and elapsed time. Resuming a paused machine needs free quota.",
          refresh: "The panel refreshes every 30 seconds; the refresh button forces an update. When capacity is exhausted, stop a running machine to start or resume another.",
          orgPanel: "If you manage an organisation, a second panel shows the usage of all its members: the budget is shared between them."
        },

        sources: {
          title: "Personal, organisation or assigned license",
          description: "A subscription can come from three sources. The badge on the card tells you which one is active.",
          personal: {
            title: "Personal subscription",
            description: "You subscribed to it and you manage it: billing, plan changes, cancellation."
          },
          organization: {
            title: "Organisation subscription",
            description: "Your organisation (school, training organisation, team) holds a plan and you inherit it as a member. The plan applied to each role is configured by the platform administrator together with the organisation."
          },
          assigned: {
            title: "Assigned license",
            description: "A seat bought by a trainer or an organisation was assigned to you. You can neither modify nor cancel it; the billing section and the Available plans menu are hidden. In the session composer, only the sizes this plan allows are shown."
          },
          assignedNote: "With an assigned license you cannot downgrade to a lower plan, but you can subscribe to a higher personal plan — or activate Discovery if you never had a personal subscription."
        },

        cancel: {
          title: "Cancelling and reactivating",
          description: "The Cancel button on the dashboard opens a confirmation with two options:",
          atPeriodEnd: "At the end of the paid period — you keep access until the date shown, then the subscription stops. The card shows “Access until”.",
          immediately: "Immediately — the subscription stops right away.",
          reactivate: "Until the end of the period is reached, the Reactivate button undoes the cancellation. After a cancellation, the dashboard also offers to reactivate the last subscription, or to activate the Discovery plan.",
          portal: "The Stripe portal (Manage subscription button) also lets you update your card and review payments; see the Billing page."
        },

        nextSteps: {
          billing: {
            title: "Billing and payments",
            description: "Invoices, billing addresses and payment methods"
          },
          organizations: {
            title: "Organisations",
            description: "How an organisation shares its plan with its members"
          },
          terminals: {
            title: "Terminal sessions",
            description: "Compose a session with the sizes your plan allows"
          }
        }
      },

      billing: {
        title: "Billing and payments",
        intro: "Where to find your invoices, enter a billing address and manage your payment methods.",

        whereToFind: {
          title: "Where to find these pages",
          description: "Click your name at the top right: the Billing & Payment section of the menu holds Payment Methods, Billing Addresses and Invoices. Your My subscription dashboard also shows your three most recent invoices.",
          verified: "The Payment Methods and Billing Addresses pages require a verified email address.",
          assigned: "If your plan is provided by an organisation or an assigned license, you are not billed: these pages stay reachable but empty."
        },

        invoices: {
          title: "Invoices",
          description: "The Invoices page lists every invoice issued for your account, synchronised from Stripe.",
          filter: "Filter by status: all, paid, unpaid, drafts, voided, refunded or partially refunded.",
          refresh: "The Refresh button resynchronises the list with Stripe.",
          details: "Each invoice shows its number, amount, date, due date and payment date; an overdue invoice is flagged.",
          download: "Download opens the invoice PDF; View in Stripe opens the page hosted by Stripe, where you can also pay it if it is pending.",
          screenshot: "The Invoices page of an account that has not bought anything yet."
        },

        addresses: {
          title: "Billing addresses",
          description: "A billing address appears on your invoices. You can store several and mark one as default.",
          fields: "Available fields: company name, SIRET, VAT number, address (two lines), postal code, city, state, country.",
          default: "The default address carries a badge; the Set as default button switches to another one.",
          edit: "Add, edit or delete an address with the buttons in the list."
        },

        paymentMethods: {
          title: "Payment methods",
          description: "The Payment Methods page lists your saved cards: brand, last four digits, expiry date, default card and a warning when the expiry is close.",
          add: "To add or replace a card, the Add a card button opens the Stripe portal; when you come back, the list is resynchronised.",
          default: "The Set as default button picks the card used for the next charges."
        },

        portal: {
          title: "The Stripe portal",
          description: "Labinux stores no card data: payments and cards are handled by Stripe. The portal opens from Manage subscription (dashboard) or Add a card (payment methods) and brings you back to the app afterwards. There you can:",
          card: "update your card;",
          history: "review your payment history;",
          invoices: "download your invoices."
        },

        nextSteps: {
          subscription: {
            title: "Subscription and plans",
            description: "Subscribe, change plan, cancel"
          },
          licenses: {
            title: "Learner licenses",
            description: "Buy and assign seats to your learners"
          },
          settings: {
            title: "Settings",
            description: "Language, theme, account security"
          }
        }
      },

      rolesAndPermissions: {
        title: "Roles and permissions",
        intro: "Who can do what: the two platform roles, then the roles inside an organisation and inside a class.",
        overviewTitle: "Overview",
        overviewDescription: "Rights are read at three levels. On the platform everyone is a “member”; what makes the difference is your role in each organisation and each class.",
        platformLevel: "Platform",
        platformLevelDesc: "Only two roles: member and administrator. Every real user — learners, instructors, organisation managers — is a member. The administrator is the platform operator.",
        organizationLevel: "Organisation",
        organizationLevelDesc: "Member, instructor, manager or owner. The role decides who administers the organisation and who may create classes in it.",
        groupLevel: "Class",
        groupLevelDesc: "Member (learner), manager (co-trainer) or owner (the class creator).",
        orgRolesTitle: "Roles in an organisation",
        orgRolesDescription: "The role is changed from the organisation's Members tab; only an owner can name another owner.",
        permission: "Action",
        owner: "Owner",
        manager: "Manager",
        teacher: "Instructor",
        member: "Member",
        viewOrganization: "View the organisation and its members",
        useOrgPlan: "Use the organisation plan in their terminals",
        createClasses: "Create classes and run their own",
        authorScenarios: "Write labs for the organisation",
        manageAllClasses: "Manage every class of the organisation",
        inviteMembers: "Add or import members",
        removeMembers: "Remove members",
        changeRoles: "Change members' roles",
        promoteToOwner: "Name an owner",
        manageBilling: "Manage the organisation subscription",
        editOrgSettings: "Edit settings",
        deleteOrganization: "Delete the organisation",
        transferOwnership: "Transfer ownership",
        allowed: "Allowed",
        partial: "Partial",
        denied: "Not allowed",
        cannotPromoteToOwner: "Can assign member, instructor or manager, but not owner",
        groupRolesTitle: "Roles in a class",
        groupRolesDescription: "A class is a group of the organisation, with its own three roles. The trainer who creates it is its owner and can add co-trainers as managers; learners are members.",
        groupOwner: "Owner",
        groupManager: "Manager",
        groupMember: "Member",
        groupViewClass: "See the class and their own progress",
        groupLaunchScenarios: "Launch the labs assigned to the class",
        groupAssignScenarios: "Assign labs and launch sessions for the class",
        groupFollowLearners: "Follow learners live, read results and analytics",
        groupManageMembers: "Add or remove members",
        groupChangeRoles: "Change members' roles",
        groupRenameArchiveClass: "Rename or archive the class",
        groupDeleteClass: "Delete the class",
        groupCannotPromoteToOwner: "A manager can name other managers, but not an owner. The owner can never be removed from the class.",
        orgManagersDeleteAnyClass: "Organisation managers and owners can delete any class of their organisation.",
        noTeacherInClassTitle: "Why is there no Instructor role in a class?",
        noTeacherInClassDesc: "Instructor is an organisation role: it is what allows someone to create classes. Inside a class, the person who runs it is its owner (when they created it) or a manager (when added as co-trainer). To have someone teach a class, give them the Instructor role in the organisation, then let them create the class, or add them to an existing class as manager.",
        orgManagersManageAllClasses: "Organisation managers and owners do not need to be added to a class: they can already manage every class of their organisation. An instructor manages only the classes they own or were added to as manager.",
        platformAdminTitle: "Platform administrator",
        platformAdminNoticeTitle: "Reserved for the operator",
        platformAdminNoticeDesc: "The administrator bypasses organisation and class roles and sees all data. It is not a role you can assign: a school or training-organisation manager is a member holding the owner role of their organisation. In the interface, elements visible only thanks to this role carry a badge.",
        scenariosTitle: "Frequent questions",
        scenario1Question: "Can a manager delete the organisation?",
        scenario1Answer: "No. Only an owner can delete the organisation or transfer its ownership.",
        scenario2Question: "Which role should someone who runs classes get?",
        scenario2Answer: "Instructor is enough to create classes, enrol learners and follow them. Manager adds the administration of the organisation: members, subscription, settings.",
        scenario3Question: "What happens if the owner leaves the organisation?",
        scenario3Answer: "They must first transfer ownership to another member. An account cannot be deleted while it owns an organisation or a class.",
        scenario4Question: "Can I hold several roles?",
        scenario4Answer: "Yes. You can own one organisation, teach in another and be a learner in a class of a third. The user menu switches the active organisation.",
        reference: {
          title: "Technical reference",
          description: "For integrators, the permissions reference lists every API endpoint with its platform role and its access rule.",
          button: "Open the permissions reference"
        }
      },

      settings: {
        title: "Settings and preferences",
        intro: "The Preferences, Security and Access keys pages of My account set your language, appearance, landing page, notifications, password and keys.",
        overview: {
          title: "Reaching the settings",
          description: "Click your initials at the top right, then My profile. The My account menu replaces the usual navigation; \"Back to the application\" takes you back where you were.",
          autosave: "Each Preferences setting is saved as soon as you change it; \"Saved\" shows at the top of the page."
        },
        navigation: {
          title: "Navigation",
          description: "On Preferences, the home page is the page opened after login and when you click the Labinux logo.",
          defaultPage: {
            title: "Available choices",
            description: "Subscription dashboard, Terminal sessions, My classes or Groups (depending on the features enabled on the platform). Without an explicit choice, a trainer who runs classes in their active organisation lands on My classes; everyone else on Terminal sessions."
          }
        },
        localization: {
          title: "Localization",
          description: "Interface language and timezone.",
          language: {
            title: "Preferred language",
            description: "French or English. The change applies immediately to the whole interface, help included. The language selector at the top of the screen does the same."
          },
          timezone: {
            title: "Timezone",
            description: "Automatic (your browser's) or a fixed zone. It is used to display dates and times: sessions, invoices, history."
          },
          screenshot: "The Preferences page, Language and display part."
        },
        ui: {
          title: "User interface",
          description: "The look of the application.",
          theme: {
            title: "Theme",
            description: "Light, Dark or Auto (follows your system). See the Dark mode and themes page."
          },
          compact: {
            title: "Compact mode",
            description: "Reduces spacing to fit more content on screen."
          },
          screenshot: "The Preferences page, Language and display part."
        },
        notifications: {
          title: "Notifications",
          description: "Two checkboxes: Email notifications and Desktop notifications (browser notifications)."
        },
        security: {
          title: "Security",
          description: "The page shows when the password was last changed and lets you set a new one.",
          password: {
            title: "Change password",
            description: "Enter the current password, then the new one twice. Both entries must match and the password must be strong enough."
          },
          deleteAccount: {
            title: "Delete my account",
            description: "At the bottom of the Security page, \"Delete my account\" deletes it for good: terminal sessions, SSH keys, lab history and memberships are erased; invoices and payment records are kept without your name for accounting. You must first hand over the organisations and classes you own. To confirm, you type the word DELETE."
          }
        },
        sshKeys: {
          title: "Access keys",
          description: "The Access keys page shows the key that opens your terminals, and your SSH keys if you fetch courses from a private Git repository.",
          linkText: "The details are in the SSH keys guide of the Terminals section.",
          button: "SSH keys guide"
        },
        version: {
          title: "Application version",
          description: "The version numbers of the interface, the API and the terminal service are in the user menu, About section. Quote them when reporting a problem."
        },
        nextSteps: {
          themes: {
            title: "Dark mode and themes",
            description: "Pick and switch the theme"
          },
          sshKeys: {
            title: "SSH keys",
            description: "Connect to a session from your own terminal"
          },
          roles: {
            title: "Roles and permissions",
            description: "Who can do what in an organisation or a class"
          }
        }
      },
      themes: {
        title: "Dark mode and themes",
        intro: "The application offers a light theme, a dark theme and an automatic mode. The choice is saved with your account and applies everywhere, terminals included.",
        selection: {
          title: "The three modes",
          light: {
            title: "Light",
            description: "Light backgrounds, dark text. The default theme."
          },
          dark: {
            title: "Dark",
            description: "Dark backgrounds, light text: less strain in low light."
          },
          auto: {
            title: "Auto (System)",
            description: "Follows the light/dark setting of your operating system or browser, and switches along with it."
          }
        },
        whereToChange: {
          title: "Where to change the theme",
          description: "User menu (your name at the top right) > Settings > User Interface > Theme. The change is immediate and saved.",
          compact: "The same page offers compact mode, which tightens spacing.",
          button: "See the settings guide",
          screenshot: "The User interface page, where the theme is chosen."
        },
        nextSteps: {
          settings: {
            title: "Settings and preferences",
            description: "Language, landing page, notifications, security"
          },
          gettingStarted: {
            title: "Getting started with terminals",
            description: "Launch your first session"
          },
          subscription: {
            title: "Subscription and plans",
            description: "Your plan and what it allows"
          }
        }
      }
    },

    organizations: {
      overview: {
        title: "Organizations",
        intro: "An organization brings a team together around the same classes: members and their roles, classes, a lab library, and a plan to start the machines. A freelance trainer, a school or a training organization creates one to teach.",
        types: {
          title: "Your personal space and your organizations",
          description: "Your account gives you a personal space. To teach with others, you create an organization or join one.",
          personal: {
            title: "Your personal space",
            description: "It carries your own plan (Découverte, Solo, Formateur), your machines and your labs. It is not an organization: it holds no class, and its plan, invoices and settings are in My account."
          },
          team: {
            title: "An organization",
            description: "It brings together members with their roles, classes, a lab library and the training records. The Your organizations page shows a card for each one you belong to."
          },
          caption: "The Your organizations page: one card per organization, with your role, its members and classes, and the Open button."
        },
        switcher: {
          title: "Working in one organization at a time",
          description: "The whole application follows the organization you are in: \"My classes\" lists its classes, the lab catalogue shows what is assigned or shared there, and the machine sizes offered come from its plan.",
          how: "To change it, open the menu under your name, top right. The Organization section shows the current one and, when you belong to several, \"Switch organization\"."
        },
        creating: {
          title: "Creating an organization",
          description: "Creating an organization takes a plan that covers teaching: Formateur, or a School or Training organization plan. On another plan, the Your organizations page explains what is missing and points to the plans.",
          step1: {
            title: "Click \"Create an organisation\"",
            description: "The button sits top right on the Your organizations page. \"My classes\" offers the same button while you are in your personal space."
          },
          step2: {
            title: "Give it a name",
            description: "Type its name and, if you like, a description. You become its owner."
          },
          step3: {
            title: "Bring the members in",
            description: "Labinux opens the Overview of the new organization. In Members, add people one by one, or import a whole class from a CSV file."
          },
          button: "Open Your organizations"
        },
        page: {
          title: "An organization's space",
          description: "\"Open\" on a card shows the organization with its own menu on the left. Each person sees only the pages their role can use:",
          caption: "An organization's Overview: the organization's menu on the left, the figures, the classes and whom to contact.",
          overview: "<strong>Overview</strong>: your role, a few figures, the classes and whom to contact. A manager also sees the accounts of former learners that Labinux will soon erase.",
          members: "<strong>Members</strong>: who belongs to the organization, with which role and in which classes (below).",
          classes: "<strong>Classes</strong>: the classes of the organization, for instructors, managers and the owner.",
          scenarios: "<strong>Labs</strong>: the organization's library, with the labs created or imported here, which every class can use.",
          proofs: "<strong>Training records</strong>: each class's participation reports, and the accounts Labinux will erase. Managers and the owner can open it.",
          plan: "<strong>Plan and usage</strong>: the plan the organization uses and the machines running (below).",
          settings: "<strong>Settings</strong>: the name, the description, the SIRET and the training declaration number, how long former learners' accounts are kept, the labs, the AI assistant, and deleting the organization, which only the owner can do."
        },
        members: {
          title: "Members and roles",
          description: "In Members, a manager adds someone who already has a Labinux account: they type the email address and choose the role. The roles, from least to most:",
          member: "<strong>Member</strong>: a learner. They follow the labs of their classes and see no administration.",
          teacher: "<strong>Instructor</strong>: creates and runs classes, assigns labs, follows learners live and reads the results.",
          manager: "<strong>Manager</strong>: an instructor who also administers the organization, its members and their roles, file imports and password regeneration.",
          owner: "<strong>Owner</strong>: all of that, plus the retention delay and deleting the organization.",
          actions: "You change a member's role or remove them only when your role is above theirs. The owner acts on every other member.",
          import: "\"Import a file\" opens a window for managers. You pick a CSV file and the class to add the people to; Labinux checks the file first and says what the import will do. If a line is wrong, Labinux imports nothing: fix the file, then pick it again. At the end, download the passwords of the new accounts: Labinux cannot show them again.",
          offboarding: "When you archive a class, its learners leave the organization. They show under \"Former members\", with the date Labinux will erase their account. \"Reinstate\" brings them back; \"Erase now\" does not wait for the date."
        },
        plans: {
          title: "An organization's plan",
          intro: "The Plan and usage page shows the plan the organization uses, what it allows, and the machines its members run right now. You do not change plan there.",
          owner: "<strong>By default, the organization holds no plan of its own</strong>: it uses its owner's, which the owner manages in My account. If the owner changes plan, the organization changes with them.",
          direct: "<strong>A school or a training organization can have its own plan</strong>, paid directly to Labinux on a quote. To change it, contact Labinux.",
          roles: "In an organization with its own plan, the Labinux team can map a role to a plan: learners then work on a learner place, while instructors keep the full plan.",
          seats: "You can also buy places for your learners and assign them one by one: see Bulk licenses."
        },
        nextSteps: {
          classes: {
            title: "What a class is",
            description: "Teaching inside the organization"
          },
          bulkImport: {
            title: "Importing members",
            description: "A CSV file of learners, imported from Members"
          },
          roles: {
            title: "Roles & permissions",
            description: "What each role can do, in detail"
          }
        }
      },

      groups: {
        title: "Groups and hierarchy",
        intro: "A class is a group: same object, same pages. The Groups menu is the organization-wide view of them, next to \"My classes\", which is the console of the ones you teach.",
        classes: {
          title: "For teaching, use \"My classes\"",
          description: "Creating a class, adding learners, assigning labs, following the class live, reading results and archiving are all done from \"My classes\" and the five pages of a class. Those guides are in the Classes section.",
          button: "The Classes section"
        },
        list: {
          title: "The Groups page",
          description: "Groups in the menu lists every group of the current organization — including the ones you do not teach — as cards:",
          card: "A card shows the state (active, archived, expired or full), the member count, the organization and the parent group. For a class you teach, it also shows how many learners are connected.",
          open: "Clicking a card opens the class on its Live page.",
          scope: "The list follows the organization you are in; switch organization to see another one's groups.",
          access: "The page is available to the Instructor, Manager and Owner roles, on a plan that covers teaching."
        },
        hierarchy: {
          title: "The group hierarchy",
          description: "\"Group hierarchy\" in the same menu draws the tree: organization, groups, sub-groups.",
          tree: "Expand or collapse everything, search a group by name, and tick \"Show archived\" to include closed classes.",
          counts: "Each group shows its direct members and its total including sub-groups.",
          move: "Drag a group onto another to move it under that parent. Organizations themselves cannot be moved.",
          details: "\"View details\" opens the group's pages."
        },
        subgroups: {
          title: "Sub-groups",
          description: "A sub-group is created from the Settings page of a class (\"Add sub-group\") or by picking a parent group in the class form. It is a class in its own right, and its members are also listed in the parent class, badged with its name."
        },
        nextSteps: {
          overview: {
            title: "What a class is",
            description: "The console and the five pages of a class"
          },
          settings: {
            title: "Settings and archiving",
            description: "Sub-groups, limits, closing a class"
          }
        }
      },

      bulkImport: {
        title: "Bulk import",
        intro: "Create the accounts, the classes and the memberships of a whole cohort from CSV files. Nothing is written before you have seen what the import will do.",
        where: {
          title: "Where and who",
          description: "From the organization page, \"Bulk import\" — or \"Import\" on the organization's card. The import is for managers and owners of the organization.",
          caption: "The bulk import page: three drop zones, then the options."
        },
        files: {
          title: "The three files",
          description: "\"Download examples\" gives you a template of each. Comma, semicolon and tab separators are all detected.",
          users: {
            title: "Users CSV (required)",
            description: "One line per person. Required: <code>email</code> and <code>name</code> — or <code>first_name</code> and <code>last_name</code>. Optional: <code>password</code> (generated when missing — the person must change it at first login), <code>role</code> (leave it empty), <code>external_id</code> (your own identifier, e.g. a student number)."
          },
          groups: {
            title: "Groups CSV (optional)",
            description: "One line per class to create: <code>group_name</code> (identifier), <code>display_name</code>, <code>description</code>, <code>parent_group</code> (for a sub-group), <code>max_members</code>, <code>expires_at</code>, <code>external_id</code>."
          },
          memberships: {
            title: "Memberships CSV (optional)",
            description: "Who goes where: <code>user_email</code>, <code>group_name</code>, <code>role</code> — <code>member</code> for a learner, <code>teacher</code>, <code>manager</code> or <code>owner</code> for staff."
          },
          nameSplit: "A single <code>name</code> column is split into first and last name. Open the preview of the users file (the eye on the drop zone) to check and adjust the cut for each line."
        },
        options: {
          title: "The options",
          update: "<strong>Update existing users if found</strong> — an email already known is updated instead of skipped.",
          verified: "<strong>Mark imported email addresses as verified</strong> — ticked by default: the organization vouches for the addresses, learners log in at once. Untick to make each learner confirm their address by email first.",
          target: "<strong>Target group</strong> — every imported user is added to this class, on top of the memberships file. The simplest way to fill one class."
        },
        run: {
          title: "Validate, then import",
          step1: {
            title: "\"Validate & Import\"",
            description: "The files are parsed and the whole import is simulated. Nothing is written yet."
          },
          step2: {
            title: "Read the summary",
            description: "How many users will be created, updated or skipped, how many groups and memberships, then the warnings and the errors with their row and field. On errors, \"Back\", fix the file, and validate again."
          },
          step3: {
            title: "\"Proceed with import\"",
            description: "The import runs; do not close the window. The result screen gives the counts and, if some rows failed, the errors."
          },
          step4: {
            title: "Download the credentials",
            description: "When passwords were generated, the result screen offers a CSV of them. It is the only time they are shown: download it before closing. Later, passwords can be regenerated for selected learners from the Learners page of a class — by a manager or owner of the organization."
          }
        },
        nextSteps: {
          classes: {
            title: "Adding learners",
            description: "The class-side view of the same steps"
          },
          overview: {
            title: "Organizations",
            description: "Members, roles and plans"
          }
        }
      },

      bulkLicenses: {
        title: "Bulk licenses",
        intro: "Learner seats bought in packs, then assigned one by one to the people who need them. For trainers whose learners are not covered by an organization plan.",
        what: {
          title: "What a seat is",
          description: "A seat gives one learner a plan of their own for a period — a number of days, or a month — so they can run terminals and labs within that plan's limits. Seats are bought in a batch; a batch is then assigned, added to, or cancelled.",
          eligibility: "Buying seats requires a plan that allows it (Formateur). On another plan the page says \"Your plan does not allow buying seats for learners\"."
        },
        purchase: {
          title: "Buying a batch",
          description: "On the Places for your learners page, the \"Buy places\" button opens a dialog.",
          step1: {
            title: "Describe your class",
            description: "Give the number of learners, from 1 to 200, and the duration: 1 to 10 days, or one month."
          },
          step2: {
            title: "Read the price",
            description: "The dialog shows the price per learner and the total including VAT. When several offers fit, Labinux picks the cheapest."
          },
          step3: {
            title: "Class, promo code, payment",
            description: "Link the purchase to a class if you like: its members get a place right away. Enter a promo code if you have one, then \"Continue to payment\". Your email address must be verified to buy."
          },
          after: "After payment you come back to Places for your learners. Your places reach the list within a minute. If they take longer, the page says so: you have nothing to redo."
        },
        manage: {
          title: "Managing a batch",
          description: "The Places for your learners page lists your purchases: places assigned, period and state (upcoming, running, ended, canceled).",
          batch: "<strong>View</strong> opens a purchase: its places, assigned or free, and a search by name or email.",
          assign: "<strong>Assign</strong>: search a user by name or email and give them a place. It takes effect at once.",
          revoke: "<strong>Remove</strong>: the learner loses access at once and the place is free again.",
          add: "<strong>Add places</strong>: grows the purchase.",
          delete: "<strong>Delete this place</strong>, on a free place: your total goes down by one, with a prorated credit. A canceled purchase is deleted from its row's menu."
        },
        nextSteps: {
          organizations: {
            title: "Organizations",
            description: "When an organization plan covers learners instead"
          },
          subscription: {
            title: "Subscription & plans",
            description: "Your own plan and what it allows"
          }
        }
      }
    },

    scenarios: {
      gettingStarted: {
        title: "Getting started with labs",
        intro: "A lab is a guided exercise: a real Linux machine on one side, instructions on the other, and a [[Verify]] button that checks your work step after step. This page follows a lab from the catalogue to your history.",
        open: "Open My labs",
        catalogue: {
          title: "The My labs page",
          description: "Open My labs. At the top, the lab you have started, with the step you are on. Then come your class's labs, filed by course, then the labs open to all. A search box and filters (To do, In progress, Finished) help you find one.",
          shot: "The My labs page: the lab under way, then the class's labs by course, each with its state and its button.",
          card: "Each row says where you stand, the number of steps, the estimated duration and when the lab is due. Click the name of a course to fold it.",
          language: "A lab offered in several languages shows a [[Language]] selector. Choose before starting: the machine is built in that language and cannot be rebuilt afterwards.",
          unavailable: "A lab you cannot start right now has no button. Its row says why, and what would unblock it."
        },
        launch: {
          title: "Starting a lab",
          description: "Click [[Start]]. A preparation screen follows the three phases: creating your terminal, installing and configuring the environment, preparing the first step. It usually takes under a minute; [[Cancel]] is available if you change your mind.",
          budget: "A lab session is a terminal session: it counts against the same CPU and RAM budget as the sessions you create by hand, and appears in My machines.",
          existing: "A lab you have started shows [[Resume]]. A finished one shows [[Review]], and its ⋮ menu offers [[Start again]]."
        },
        player: {
          title: "The player",
          description: "Once ready, you land on the player: the terminal on the left, the step panel on the right, and a resizable divider between them.",
          shot: "The player: the terminal on the left with its Stop and Destroy buttons, the step panel on the right with Verify and Reset step, the progress dots at the bottom, and the Lab briefing button in the top bar.",
          briefing: "[[Lab briefing]], in the top bar, reopens the lab’s introduction.",
          terminal: "The terminal behaves like a standalone session: connection status, remaining time, [[Stop]] (persistent sessions only) and [[Destroy]]. Under it, the command history, and the flags found when the lab uses flags.",
          panel: "The step panel shows the current step’s instructions. Clicking a command in them pastes it into the terminal. At the bottom, one dot per step shows where you are.",
          abandon: "[[Abandon the attempt]], top right, ends the run for good, after a confirmation. The session stays in your history as Abandoned."
        },
        stepTypes: {
          title: "The four kinds of step",
          terminal: {
            name: "Terminal",
            text: "Do something in the machine, then click [[Verify]]. A script checks the result; if it is not right yet, the panel says so and you try again."
          },
          info: {
            name: "Reading",
            text: "Text only, no exercise. Click [[I've read this, next]] to move on."
          },
          flag: {
            name: "Flag",
            text: "The step asks for an answer: a token hidden in the machine, or a word you work out. Type it, then [[Submit]]."
          },
          quiz: {
            name: "Quiz",
            text: "One or more questions. Answer them all, then [[Submit my answers]]. Depending on the lab, you see either just your score, or the correct answers with an explanation. In the second case, [[Try the quiz again]] lets you start over; in the first, your answers are final."
          }
        },
        stuck: {
          title: "When you are stuck",
          hints: {
            name: "Hints",
            text: "They are revealed one level at a time with [[Show Hint]]. Your trainer can see how many hints you used."
          },
          reset: {
            name: "Reset step",
            text: "[[Reset step]] rebuilds the machine for the current step only, keeping what earlier steps did. Useful when you deleted a file or broke a service."
          },
          preparing: {
            name: "A preparation that fails",
            text: "It is not part of the exercise: click [[Restart preparation]]. If it keeps failing, tell your trainer."
          }
        },
        endings: {
          title: "How a run ends",
          completed: {
            name: "Completed",
            text: "After the last step, the panel shows your results: steps completed and time spent."
          },
          abandoned: {
            name: "Abandoned",
            text: "You clicked [[Abandon the attempt]], in the player or in your history."
          },
          expired: {
            name: "Expired",
            text: "The terminal reached its time limit before the last step. Launch the lab again to start over."
          }
        },
        history: {
          title: "Your earlier attempts",
          description: "Each lab appears once, with the attempt to resume or, failing that, the last finished one and its grade. Its ⋮ menu shows your earlier attempts. The labs you are no longer offered stay at the bottom of the page, with your results.",
          resume: "[[Resume]] reopens the player of an active run.",
          review: "[[Review]] opens a finished run read-only: the terminal is gone, but the steps and your command history are still there."
        },
        nextSteps: {
          terminals: "how the terminal under a lab works",
          managing: "where a lab session appears among your other sessions",
          creation: "for trainers, building your own labs"
        }
      },

      creation: {
        title: "Creating labs",
        intro: "As a trainer you build labs in the Lab Editor: a lab node, steps chained one after the other, and for each step the text the learner reads and the scripts that prepare and check it. This page walks the editor and the import, archive and health tools around it.",
        access: {
          title: "Who can open the editor",
          description: "Labs › Lab Editor is available to instructors, managers and owners of an organisation, to people who manage a class, and to platform administrators. A learner who follows the link is sent back to their sessions.",
          shot: "The catalogue as a trainer sees it: the labs of the organisation, ready to launch, with the language selector on the multilingual one."
        },
        layout: {
          title: "The editor at a glance",
          description: "The page has three columns. Left, the outline: a card summing up the lab (click it to open its settings), then the steps as a numbered list. Centre, the step you selected, edited in place: its title, its tabs, and beside the Markdown, what the learner will read. Right, the checks, the lab's settings in plain words, and the classes it is assigned to; on a narrow screen this column folds into icons.",
          header: "The top bar holds the lab selector (your labs first, then the platform's), Create a lab, the organisation, whether the lab is ready to play, whether the open step is saved, Import (a KillerCoda archive, a JSON file, or Create with AI), Export, Improve with AI, a ⋯ menu with copy, archive and delete, and Play as learner.",
          readOnly: "A lab you may not edit (a platform lab, or one from another organisation) opens read-only: its steps show as the learner reads them, without their scripts or answers. Duplicate into my organization makes an editable copy in an organisation or class of yours, and opens it.",
          shot: "The editor on one of the organisation's labs: the outline on the left, the open step in the centre with its Markdown and what the learner reads, the controls folded on the right.",
          machines: {
            description: "The page has three columns. Left, the lab's equipment and its drawing: this panel is folded when the lab has one machine. Centre, one tab per machine with its settings: its name, its template and its scripts. Right, a card summing up the lab (click it to open its settings), the list of steps, and below it the step you selected, edited in place: its title, its tabs, and beside the Markdown, what the learner will read. At the far right, icons open the checks, the lab's settings, its classes and the step library.",
            shot: "The editor on a lab with one machine: the equipment folded on the left, the machine's settings in the centre, the list of steps and the open step on the right."
          }
        },
        scenario: {
          title: "Create a lab",
          description: "Click Create a lab. Fill in the General and Content tabs, then save: the other tabs appear afterwards.",
          general: "General — name, title, difficulty, estimated time, description, and Where to create: an organisation, one of your classes (the lab is then assigned to that class automatically), or the platform for administrators.",
          content: "Content — Markdown texts: the introduction shown before the first step (the briefing), the completion text, the objectives and the prerequisites.",
          setup: "Setup — the global setup script, run once when the learner's terminal is created, before step 1. Use it to install packages and lay out files.",
          options: "Options — the machine size the lab runs at, the hostname and the OS type. It also holds the lab's settings: CTF flags, crash traps (every flag is deployed at start and a crash resets progress), and whether the learner may publish a port.",
          languages: "Languages, in the Options tab — the languages you offer the lab in, and its default language. Ticking a second language turns on the translation editor: a language selector appears in the top bar and in each dialog, with a coverage indicator, and you translate titles and texts language by language. Scripts are shared by all languages.",
          vocabulary: "Vocabulary — the names of the objects a script refers to (a file, a directory, a service), so that one script works in every language: translate the names here, not the scripts.",
          messages: "Messages — the sentences the lab's checks print, to reread and translate in one place.",
          machines: {
            setup: "The setup script is not in this dialog. Write it in the editor, on the machine's tab: the template's script serves every lab that uses it, and What this lab adds to this machine serves only this one.",
            options: "Options — the template of the main machine, which sets its distribution, its size and its hostname. It also holds the lab's settings: CTF flags, crash traps (every flag is deployed at start and a crash resets progress), whether the learner may publish a port, and whether they may cut cables."
          }
        },
        ai: {
          title: "Write a lab with your AI",
          description: "Labinux calls no AI itself: you work with the assistant of your choice (ChatGPT, Claude, Le Chat…), by copy and paste. Import › Create with AI opens a window in three steps:",
          describe: "Describe — what the learner should practise, the content language, the level, a rough number of steps, the step types you want and where to create the lab. The language of the instructions given to your AI is chosen separately.",
          prompt: "Copy the prompt — Labinux writes a complete prompt: your request, the expected JSON format, the rules for scripts, and the distributions, sizes and features actually available on the platform. Copy it into your assistant.",
          answer: "Paste the answer — paste it as is, even wrapped in prose. Labinux counts the steps it recognises, then imports the lab the same way as a JSON file. If the import is refused, every problem is listed, with a ready-made fix-up prompt to copy back to your assistant.",
          improve: "Improve with AI, in the top bar, does the same on the open lab: describe the change you want, the prompt carries the lab's JSON export, and the answer updates it in place, after showing you the steps added and removed.",
          shotDescribe: "Create with AI, step 1: the request, the language, the level, the step types and the organisation to create the lab in.",
          shotPrompt: "Step 2: the prompt Labinux writes, to copy into the assistant of your choice."
        },
        steps: {
          title: "Add steps",
          description: "Click Add a step under the list and pick a type, or hover between two steps and click the + to insert one there. The new step opens in the centre; it is written when you save it. To reuse steps from another lab — yours, your organisation's or the platform's — open the Step library tab on the right: preview a step, tick one or several, and insert them after the selected step or drag them into the list; the copy keeps their scripts. Four types exist; the type decides which tabs the step shows.",
          terminal: "Terminal — the learner works in the machine and clicks Verify. Tabs: Instructions, Hints, Verification, Setup, Demonstration, Effects.",
          info: "Info — text to read, nothing to do. Tabs: Instructions, Effects.",
          flag: "Flag — the learner submits an answer. Tabs: Instructions, Hints, Setup, Effects, plus the flag path and level.",
          quiz: "Quiz — questions. Tabs: Instructions, Hints, Questions, Effects.",
          libraryShot: "The step library: two GameShell steps ticked, ready to insert after step 1, and the preview of one of them."
        },
        stepDialog: {
          title: "Fill in a step",
          content: "Instructions — the instructions, in Markdown, with what the learner will see rendered beside them; the title is edited at the top of the step. A command tagged with the KillerCoda exec marker — the command in backticks, immediately followed by the word exec in double braces — becomes click-to-paste in the player.",
          hints: "Hints — the progressive hints, revealed level by level. Separate levels with ### Hint 1, ### Hint 2 headings (or ### Indice 1 in French); a hint text with no heading is a single level.",
          verify: "Verify — a shell script run in the container when the learner clicks Verify. Exit code 0 validates the step; anything else keeps the learner on it. Print what you check: the output helps them. Insert a template adds a ready-made check (file present, package installed, service running, port listening…) to adapt. Test this check runs the script on your preview of the lab, without leaving the editor or moving the preview forward.",
          verifyShot: "The Verification tab of a terminal step, with the Insert a template menu open.",
          background: "Setup — a script run in the container when the learner reaches the step, in the background: start a service, plant a file, break something on purpose. It runs again if the learner's machine is rebuilt: see Setup scripts that survive a rebuild, below.",
          foreground: "Demonstration — commands typed into the learner's live shell when they reach the step, as if they had typed them. Keep it short; they see it happen.",
          flag: "Flag steps — tick Has flag and give a Flag path: when the learner reaches the step, a FLAG token unique to their session, is written to that file in the container, and the step is validated when they submit it. Flag level is a free number kept with the step.",
          questions: "Questions — for a quiz: add questions, pick a type (multiple choice, multi-answer, true/false, free text), mark the correct options, optionally give points and an explanation. Show feedback after submission switches the quiz from exam mode (score only) to learning mode (answers and explanations shown).",
          effects: "Effects — an intro effect drawn in the terminal when the learner arrives on the step, and an outro effect once they validate it, each with a short text. Purely visual."
        },
        setupScripts: {
          title: "Setup scripts that survive a rebuild",
          description: "A step's Background script runs before the step starts. If the learner's machine has to be rebuilt — the container was lost, for instance — the lab setup runs again, then each step's Background script, steps 1 to N, in order. So each script must make sure everything its step needs is there, including what the learner built in earlier steps: create what's missing, never overwrite what exists. Running it twice must be harmless.",
          earlierFile: {
            title: "Recreate what an earlier step produced",
            description: "Step 1 had the learner write /srv/app/app.conf. Step 2 needs it: create it only if it is missing."
          },
          validAnswer: {
            title: "Accept the learner's own valid answer",
            description: "Step 1 asked for a port. port=9090 is as valid as your 8080. Check that a valid port is set, not that it matches yours: add your value only when no valid port is set, and keep everything else in the file. Step 1's verify script should accept the same forms (spaces around =, trailing spaces)."
          },
          service: {
            title: "Install and start, only if needed (Debian/Ubuntu)",
            description: "Test before acting: skip the install when the package is already there, and start the service only when it is not running. Refresh the package lists first: they are empty on a fresh image."
          },
          brokenOnPurpose: {
            title: "Steps that break something on purpose",
            description: "A step that breaks something for the learner to repair is replayed on a rebuild too, and breaks it again. If a later step relies on the repair, the setup script of the step right after the breaking one must redo it when the thing is still broken. Test the symptom, not your own fix: check that the service answers, not that your exact config line is there — the learner's valid repair may differ from yours."
          }
        },
        chaining: {
          title: "Chain the steps and save",
          description: "Steps run in the order of the list. Drag a step to another place, or use the arrows that appear on hover (Alt+Up and Alt+Down from the keyboard): the new order is saved at once. A step's own changes are saved with its Save button; the top bar says when something is not saved, and the editor asks before you leave a step with unsaved changes.",
          reorder: "Duplicate and Delete are in the step's ⋯ menu. Deleting a step closes the gap: the steps after it move up."
        },
        preview: {
          title: "Play it as a learner",
          description: "Play as learner provisions a real terminal (it counts against your own session limit) and opens the player exactly as a learner sees it. Walk through the steps, then destroy the session. Edits made while a run is in progress do not change that run: start a new preview."
        },
        importExport: {
          title: "Import and export",
          description: "The editor's Import menu, like the Labs tab of an organisation or a class, accepts two formats:",
          killercoda: "Import KillerCoda — a .zip or .tar.gz archive (10 MB max) laid out like a KillerCoda scenario: an index.json, one directory per step with its text and scripts, assets. Hints written with ### Hint n headings become hint levels; an optional extensions.json per step declares the step type and quiz questions.",
          json: "Import JSON — a .json file (5 MB max) exported from Labinux with Export JSON. It must contain a title and steps. Importing a lab that already exists in the organisation updates it.",
          export: "Export as JSON and Export as KillerCoda archive, in the editor's ⋮ menu and on the organisation's Labs tab, download the lab in either format: to back it up, move it to another organisation, or edit it in a text editor."
        },
        archive: {
          title: "Archive a lab",
          description: "Archive, in the editor's ⋮ menu or on the Labs tab, withdraws a lab without deleting it: it is no longer offered to learners, assignable or launchable, but past results keep it in their history and runs in progress finish normally. Restore brings it back at any time. Delete, on the Labs tab, removes it for good."
        },
        health: {
          title: "Lab health",
          description: "Platform administrators have an Administration › Lab health page that lists what a lab promises and cannot keep: a language declared but not offered, a step with no way to pass it. Nothing there is reported to learners; if a lab of yours behaves oddly, ask your administrator to check it."
        },
        nextSteps: {
          gettingStarted: "What the learner sees: catalogue, player, history.",
          classes: "Assign labs to a class and follow learners live."
        }
      }
    }
  }
};
