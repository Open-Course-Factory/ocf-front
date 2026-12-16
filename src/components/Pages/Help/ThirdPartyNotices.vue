<!--
  The notices the licences of the software adapted or shipped in the front ask
  for: unlab's MIT notice (labinuxSwitch, labinuxNic, labinuxNicRecords,
  LabDeviceArt), unkernel's MIT notice, and the offer of the source of the GPL
  programs the page sends to the browser (unkernel.wasm, virgl, kwvk-naga).
  Licence texts stay in English: they are the legal text, not a translation of
  it.
-->
<template>
  <div class="help-article">
    <div class="help-nav">
      <router-link :to="helpMainRoute" class="back-link">
        <i class="fas fa-arrow-left"></i>
        {{ t('thirdPartyHelp.back') }}
      </router-link>
    </div>

    <div class="article-header">
      <h1><i class="fas fa-balance-scale"></i> {{ t('thirdPartyHelp.title') }}</h1>
      <p class="article-description">{{ t('thirdPartyHelp.intro') }}</p>
    </div>

    <div class="article-content">
      <section class="help-section">
        <h2><i class="fas fa-network-wired"></i> unlab</h2>
        <p>{{ t('thirdPartyHelp.unlab.what') }}</p>
        <p><a href="https://github.com/gregbell/unlab" target="_blank" rel="noopener">https://github.com/gregbell/unlab</a></p>
        <pre class="code-example"><code>{{ mitLicence(UNLAB_COPYRIGHT) }}</code></pre>
      </section>

      <section class="help-section">
        <h2><i class="fas fa-microchip"></i> unkernel</h2>
        <p>{{ t('thirdPartyHelp.unkernel.what', { version: unkernelVersion }) }}</p>
        <pre class="code-example"><code>{{ mitLicence(UNKERNEL_COPYRIGHT) }}</code></pre>
        <p>
          {{ t('thirdPartyHelp.unkernel.thirdParty') }}
          <a :href="`${UPSTREAM}/blob/${tag}/THIRD-PARTY.md`" target="_blank" rel="noopener">THIRD-PARTY.md</a>
        </p>
        <p>
          {{ t('thirdPartyHelp.unkernel.desktop') }}
          <a href="/unkernel-desktop/licenses.md" target="_blank" rel="noopener">licenses.md</a>
        </p>
      </section>

      <section class="help-section">
        <h2><i class="fab fa-linux"></i> {{ t('thirdPartyHelp.gpl.title') }}</h2>
        <p>{{ t('thirdPartyHelp.gpl.what') }}</p>
        <ul>
          <li>{{ t('thirdPartyHelp.gpl.kernel', SHIPPED) }}</li>
          <li>{{ t('thirdPartyHelp.gpl.virgl', SHIPPED) }}</li>
          <li>{{ t('thirdPartyHelp.gpl.naga') }}</li>
        </ul>
        <p>
          {{ t('thirdPartyHelp.gpl.partNotices') }}
          <a href="/licenses/unkernel-third-party.txt" target="_blank" rel="noopener">unkernel-third-party.txt</a>
        </p>
        <p>{{ t('thirdPartyHelp.gpl.offer', { version: unkernelVersion, tag }) }}</p>
        <ul>
          <li><a :href="`${UPSTREAM}/tree/${tag}`" target="_blank" rel="noopener">{{ UPSTREAM }}/tree/{{ tag }}</a></li>
        </ul>
        <p>
          {{ t('thirdPartyHelp.gpl.byMail') }}
          <a :href="`mailto:${SUPPORT_EMAIL}`">{{ SUPPORT_EMAIL }}</a>
        </p>
        <p>
          {{ t('thirdPartyHelp.gpl.licence') }}
          <a href="/licenses/GPL-2.0.txt" target="_blank" rel="noopener">GPL-2.0.txt</a>
        </p>
      </section>

      <section class="help-section">
        <h2><i class="fab fa-debian"></i> {{ t('thirdPartyHelp.debian.title') }}</h2>
        <p>{{ t('thirdPartyHelp.debian.what') }}</p>
        <p>{{ t('thirdPartyHelp.debian.source') }}</p>
        <ul>
          <li><a href="https://deb.debian.org/debian" target="_blank" rel="noopener">https://deb.debian.org/debian</a></li>
          <li><a href="https://snapshot.debian.org" target="_blank" rel="noopener">https://snapshot.debian.org</a></li>
        </ul>
        <p>
          {{ t('thirdPartyHelp.debian.ours') }}
          <a :href="`mailto:${SUPPORT_EMAIL}`">{{ SUPPORT_EMAIL }}</a>
        </p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { version as unkernelVersion } from 'unkernel/package.json'
import { useTranslations } from '../../../composables/useTranslations'
import { SUPPORT_EMAIL } from '../../../config/contact'

const UPSTREAM = 'https://github.com/pithings/unkernel'
// unkernel tags each release v<version> on GitHub.
const tag = `v${unkernelVersion}`
// What unkernel's THIRD-PARTY.md gives for this version; its test fails when
// a bump of unkernel changes one.
const SHIPPED = { linux: '7.3', busybox: '1.37.0', virgl: '1.3.0', emscripten: '6.0.13' }

const UNLAB_COPYRIGHT = 'Copyright (c) 2026 Greg Bell'
const UNKERNEL_COPYRIGHT = 'Copyright (c) 2026 Pooya Parsa <pooya@pi0.io>'
const mitLicence = (copyright: string) => `MIT License

${copyright}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`

const route = useRoute()
const helpMainRoute = computed(() => route.path.startsWith('/help-public') ? '/help-public' : '/help')

const { t } = useTranslations({
  en: {
    thirdPartyHelp: {
      back: 'Back to help',
      title: 'Third-party software',
      intro: 'Labinux uses free software written by others. This page lists it, with its licence and where to find its source code.',
      unlab: {
        what: 'unlab, by Greg Bell, runs several machines in a browser and links them with cables and switches. Labinux adapted three of its parts for the labs whose machines run in your browser: the switch, the network card on the page\'s side, and the drawings of the switch and the screen.'
      },
      unkernel: {
        what: 'unkernel, by Pooya Parsa, runs a Linux machine in a browser tab. Its own code is under GPL-2.0-or-later, except its SDK and its page, which are under the MIT licence. Labinux uses version {version}. The JavaScript of this site includes its SDK, under the MIT licence below. The section on GPL software, further down, covers the rest.',
        thirdParty: 'unkernel lists everything else it carries, with the licence of each part, in its file',
        desktop: 'The desktop some labs show is unkernel\'s page. This file gives the licences of the software in it (wland, wterm, React, the Geist fonts):'
      },
      gpl: {
        title: 'The GPL software of the machines in your browser',
        what: 'When a machine starts in your browser, this site sends your browser three programs under the GNU General Public License (GPL):',
        kernel: 'unkernel.wasm: the Linux kernel {linux} and BusyBox {busybox}, under GPL-2.0. The Linux source is the stable tag published on kernel.org, with the patches in the kernel/patches/linux folder. BusyBox comes from Alpine Linux\'s busybox-static package (source on busybox.net).',
        virgl: 'virgl.mjs and virgl.wasm: the 3D graphics renderer, under GPL-2.0-or-later. It is virglrenderer {virgl}, with the patches in the gl/patches/virglrenderer folder, compiled to WebAssembly by Emscripten {emscripten} with unkernel\'s code in the gl/wasm folder. Its parts keep their own licences: MIT, BSD and Apache-2.0.',
        naga: 'kwvk-naga.wasm: unkernel\'s Vulkan shader translator, in the vk/naga folder, under GPL-2.0-or-later. It is compiled with the Rust crates locked in vk/naga/Cargo.lock, under MIT or Apache-2.0.',
        partNotices: 'The copyright notices and licence texts of these parts, as unkernel gives them in its THIRD-PARTY.md file:',
        offer: 'You can get the complete source code of these files, for version {version} of unkernel, with the build scripts. It is in the unkernel project on GitHub, at tag {tag}:',
        byMail: 'If you cannot download it, write to us and we will send it to you:',
        licence: 'The text of the GPL-2.0 licence, which applies to all three programs:'
      },
      debian: {
        title: 'The Debian system of the machines in your browser',
        what: 'The machines in your browser run Debian. Each of its packages keeps its own licence: inside the machine, you can read it in /usr/share/doc/<package>/copyright.',
        source: 'Their source code is in the Debian archive. For the exact versions these machines use, see snapshot.debian.org:',
        ours: 'We have made small changes to some of unkernel\'s files in this system. Write to us and we will send you their source code:'
      }
    }
  },
  fr: {
    thirdPartyHelp: {
      back: 'Retour à l\'aide',
      title: 'Logiciels tiers',
      intro: 'Labinux utilise des logiciels libres écrits par d\'autres. Cette page les présente, avec leur licence et l\'endroit où trouver leur code source.',
      unlab: {
        what: 'unlab, de Greg Bell, fait tourner plusieurs machines dans un navigateur et les relie par des câbles et des switchs. Labinux en a repris trois parties pour les labs dont les machines tournent dans votre navigateur : le switch, la carte réseau côté page, et les dessins du switch et de l\'écran.'
      },
      unkernel: {
        what: 'unkernel, de Pooya Parsa, fait tourner une machine Linux dans un onglet du navigateur. Son propre code est sous GPL-2.0-or-later, sauf son SDK et sa page, qui sont sous licence MIT. Labinux utilise la version {version}. Le JavaScript de ce site contient son SDK, sous la licence MIT ci-dessous. La section sur les logiciels sous GPL, plus bas, couvre le reste.',
        thirdParty: 'unkernel présente tout ce qu\'il contient d\'autre, avec la licence de chaque élément, dans son fichier',
        desktop: 'Le bureau que montrent certains labs est la page d\'unkernel. Ce fichier donne les licences des logiciels qu\'elle contient (wland, wterm, React, les polices Geist) :'
      },
      gpl: {
        title: 'Les logiciels sous GPL des machines de votre navigateur',
        what: 'Quand une machine démarre dans votre navigateur, ce site envoie à votre navigateur trois programmes sous licence publique générale GNU (GPL) :',
        kernel: 'unkernel.wasm : le noyau Linux {linux} et BusyBox {busybox}, sous GPL-2.0. Le code source de Linux est le tag stable publié sur kernel.org, avec les patches du dossier kernel/patches/linux. BusyBox vient du paquet busybox-static d\'Alpine Linux (code source sur busybox.net).',
        virgl: 'virgl.mjs et virgl.wasm : le moteur de rendu 3D, sous GPL-2.0-or-later. C\'est virglrenderer {virgl}, avec les patches du dossier gl/patches/virglrenderer, compilé en WebAssembly par Emscripten {emscripten} avec le code d\'unkernel du dossier gl/wasm. Ses parties gardent leur propre licence : MIT, BSD et Apache-2.0.',
        naga: 'kwvk-naga.wasm : le traducteur de shaders Vulkan d\'unkernel, dans le dossier vk/naga, sous GPL-2.0-or-later. Il est compilé avec les crates Rust fixées dans vk/naga/Cargo.lock, sous licence MIT ou Apache-2.0.',
        partNotices: 'Les mentions de copyright et les textes de licence de ces parties, tels qu\'unkernel les donne dans son fichier THIRD-PARTY.md :',
        offer: 'Vous pouvez obtenir le code source complet de ces fichiers, pour la version {version} d\'unkernel, avec les scripts de build. Il se trouve dans le projet unkernel sur GitHub, au tag {tag} :',
        byMail: 'Si vous ne pouvez pas le télécharger, écrivez-nous et nous vous l\'enverrons :',
        licence: 'Le texte de la licence GPL-2.0, qui s\'applique aux trois programmes :'
      },
      debian: {
        title: 'Le système Debian des machines de votre navigateur',
        what: 'Les machines de votre navigateur tournent sous Debian. Chacun de ses paquets garde sa propre licence : dans la machine, vous la lisez dans /usr/share/doc/<paquet>/copyright.',
        source: 'Leur code source se trouve dans l\'archive Debian. Pour les versions exactes de ces machines, voir snapshot.debian.org :',
        ours: 'Nous avons légèrement modifié certains fichiers d\'unkernel dans ce système. Écrivez-nous et nous vous enverrons leur code source :'
      }
    }
  }
})
</script>
