<!-- Anciens membres (board 457, Members; ocf-core#492): who left with an
     archived class, when Labinux erases their account, and the ways back. -->
<template>
  <section class="labinux-panel labinux-former" aria-labelledby="former-title">
    <div>
      <h2 id="former-title" class="labinux-panel-title">{{ t('formerMembers.title') }}</h2>
      <p class="labinux-panel-intro">{{ t('formerMembers.intro') }}</p>
    </div>
    <table class="labinux-table labinux-former-table">
      <tbody>
        <tr v-for="member in members" :key="member.id" data-testid="former-row">
          <td>
            <strong class="labinux-former-name">{{ memberName(member) }}</strong>
            <span v-if="archivedClass(member)" class="labinux-former-class">
              {{ t('formerMembers.left', { name: archivedClass(member)!.display_name || archivedClass(member)!.name, date: formatDate(archivedClass(member)!.archived_at) }) }}
            </span>
          </td>
          <td>{{ member.erasure_blocked_reason || t('formerMembers.erasure', { date: formatDate(member.scheduled_erasure_at) }) }}</td>
          <td>
            <div v-if="canReachFormerMember(actor, member.role)" class="labinux-table-actions">
              <button type="button" class="labinux-btn is-small" :disabled="busy === member.id" data-testid="former-reinstate" @click="reinstate(member)">
                {{ t('formerMembers.reinstate') }}
              </button>
              <button v-if="actor.isOwner && !member.erasure_blocked_reason" type="button" class="labinux-btn is-small is-destructive" data-testid="former-erase" @click="toErase = member">
                {{ t('formerMembers.erase') }}
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>

    <BaseModal :visible="!!toErase" role="alertdialog" size="small" :title="t('formerMembers.eraseTitle', { name: toErase ? memberName(toErase) : '' })" @close="toErase = null">
      <p class="labinux-former-dialog-text">{{ t('formerMembers.eraseText') }}</p>
      <template #footer>
        <button type="button" class="labinux-btn" @click="toErase = null">{{ t('formerMembers.cancel') }}</button>
        <button type="button" class="labinux-btn is-danger" :disabled="!!busy" data-testid="former-erase-confirm" @click="erase">{{ t('formerMembers.eraseConfirm') }}</button>
      </template>
    </BaseModal>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import BaseModal from '../Modals/BaseModal.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useFormatters } from '../../composables/useFormatters'
import { useToast } from '../../composables/useToast'
import { memberName } from '../../composables/useOrganizationMembers'
import { organizationService } from '../../services/domain/organization'
import { canReachFormerMember } from '../../utils/roles'
import { extractErrorMessage } from '../../utils/formatters'
import type { OrganizationMember } from '../../types'

const props = defineProps<{
  organizationId: string
  members: OrganizationMember[]
  actor: { canManage: boolean, isOwner: boolean }
  classesOf: (userId: string) => Array<{ name: string, display_name?: string, archived_at?: string | null }>
}>()
const emit = defineEmits<{ changed: [] }>()

const { t } = useTranslations({
  en: {
    formerMembers: {
      title: 'Former members',
      intro: 'They left the organisation when their class was archived. Labinux erases their account on the date shown, unless you reinstate them.',
      left: '{name} · archived on {date}',
      erasure: 'Erasure on {date}',
      reinstate: 'Reinstate',
      erase: 'Erase now',
      eraseTitle: 'Erase the account of {name}?',
      eraseText: 'Labinux deletes the account and all its data now, without waiting for the date. You cannot undo it.',
      eraseConfirm: 'Erase the account',
      cancel: 'Cancel',
      reinstated: 'The member is back.',
      reinstateError: 'Labinux could not reinstate the member.',
      erased: 'The account is erased.',
      eraseError: 'Labinux could not erase the account.'
    }
  },
  fr: {
    formerMembers: {
      title: 'Anciens membres',
      intro: "Ils ont quitté l'organisation quand leur classe a été archivée. Labinux effacera leur compte à la date indiquée, sauf si vous les réintégrez.",
      left: '{name} · archivée le {date}',
      erasure: 'Effacement le {date}',
      reinstate: 'Réintégrer',
      erase: 'Effacer maintenant',
      eraseTitle: 'Effacer le compte de {name} ?',
      eraseText: 'Labinux supprime le compte et toutes ses données maintenant, sans attendre la date prévue. Vous ne pourrez pas annuler.',
      eraseConfirm: 'Effacer le compte',
      cancel: 'Annuler',
      reinstated: 'Le membre est réintégré.',
      reinstateError: "Labinux n'a pas pu réintégrer le membre.",
      erased: 'Le compte est effacé.',
      eraseError: "Labinux n'a pas pu effacer le compte."
    }
  }
})

const { formatDate } = useFormatters()
const toast = useToast()
const busy = ref('')
const toErase = ref<OrganizationMember | null>(null)

const archivedClass = (member: OrganizationMember) => props.classesOf(member.user_id).find(c => c.archived_at)

async function act(member: OrganizationMember, run: () => Promise<void>, done: string, failed: string) {
  busy.value = member.id
  try {
    await run()
    toast.success(t(done))
    emit('changed')
  } catch (err) {
    // A 409 names what still holds the account: the reason is the whole message.
    toast.error(extractErrorMessage(err, t(failed)))
  } finally {
    busy.value = ''
  }
}

const reinstate = (member: OrganizationMember) =>
  act(member, () => organizationService.reinstateMember(props.organizationId, member.user_id), 'formerMembers.reinstated', 'formerMembers.reinstateError')

async function erase() {
  const member = toErase.value
  if (!member) return
  await act(member, () => organizationService.eraseMember(props.organizationId, member.user_id), 'formerMembers.erased', 'formerMembers.eraseError')
  toErase.value = null
}
</script>

<style scoped>
.labinux-former {
  gap: 12px;
}

.labinux-former-table {
  min-width: 0;
}

.labinux-former-name {
  display: block;
  color: var(--color-text-primary);
}

.labinux-former-class {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.labinux-former-dialog-text {
  margin: 0;
  color: var(--color-text-secondary);
}
</style>
