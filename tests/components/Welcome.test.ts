/**
 * The welcome page, in French: the labs under way to resume, the classes, and
 * the labs open to all that the person has never run.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { reactive } from 'vue'

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))
vi.mock('vue-router', () => ({ useRouter: () => router, useRoute: () => ({ query: {} }) }))
vi.mock('../../src/composables/useNotification', () => ({ useNotification: () => ({ showError: vi.fn(), showConfirm: vi.fn(), showSuccess: vi.fn() }) }))
const api = vi.hoisted(() => ({ listScenarios: vi.fn(), getMyScenarioSessions: vi.fn(), launchScenario: vi.fn(), resumeSession: vi.fn() }))
vi.mock('../../src/services/domain/scenario', () => ({ scenarioSessionService: api }))
const organization = vi.hoisted(() => ({ personal: false }))
vi.mock('../../src/stores/organizations', () => ({ useOrganizationsStore: () => ({ currentOrganization: { id: 'org-here' }, get isPersonalOrganizationContext() { return organization.personal } }) }))
const subscription = vi.hoisted(() => ({ current: null as object | null, load: vi.fn(async () => undefined) }))
vi.mock('../../src/stores/subscriptions', () => ({ useSubscriptionsStore: () => ({ get currentSubscription() { return subscription.current }, getCurrentSubscription: subscription.load }) }))
vi.mock('../../src/composables/useAdminViewMode', () => ({ useAdminViewMode: () => ({ isAdmin: { value: false }, shouldFilterAsStandardUser: { value: false } }) }))
const teacher = vi.hoisted(() => ({ store: null as any }))
vi.mock('../../src/stores/teacherGroups', () => ({ useTeacherGroupsStore: () => teacher.store }))
const flags = vi.hoisted(() => ({ off: [] as string[] }))
vi.mock('../../src/composables/useFeatureFlags', () => ({ useFeatureFlags: () => ({ isEnabled: (name: string) => !flags.off.includes(name) }) }))

const challenges = vi.hoisted(() => ({ list: vi.fn() }))
vi.mock('../../src/services/domain/challenges/publicChallengeService', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/services/domain/challenges/publicChallengeService')>(),
  publicChallengeService: challenges
}))
import { labPalette } from '../../src/components/Showcase/posterPalette'
import Welcome from '../../src/components/Pages/Welcome.vue'
import { plansFor } from '../../src/router/accountRoutes'

const inClass = (group: string, course_name = '') => ({ assignments: [{ group_id: group, group_name: `Classe ${group}`, course_name }] })
const lab = (id: string, extra: object = {}) => ({ id, name: id, title: id, description: `À propos de ${id}`, launchable: true, step_count: 12, ...extra })
const run = (scenario_id: string, extra: object = {}) => ({
  id: `run-${scenario_id}`, scenario_id, scenario_title: scenario_id, status: 'completed', completed_at: '2026-12-10T10:00:00Z', started_at: '2026-12-09T10:00:00Z',
  terminal_session_id: `t-${scenario_id}`, completed_steps: 3, total_steps: 12, ...extra
})
const underWay = (id: string, extra: object = {}) => run(id, { status: 'active', resumable: true, resume_mode: 'live', completed_at: undefined, ...extra })

const challenge = (number: number) => ({ number, title_fr: `Défi ${number}`, title_en: '', hook_fr: '', hook_en: '', estimated_minutes: 10, og_image_url: '', publish_at: '2026-11-30T08:00:00Z', step_count: 3 })

let i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })

async function openPage(labs: object[], runs: object[] = []) {
  api.listScenarios.mockResolvedValue(labs)
  api.getMyScenarioSessions.mockResolvedValue(runs)
  i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  const wrapper = mount(Welcome, {
    global: {
      plugins: [i18n],
      stubs: { ScenarioProvisioningOverlay: true, ClassesElsewhereNotice: { template: '<p data-testid="classes-elsewhere" />' }, 'router-link': { props: ['to'], template: '<a :href="typeof to === \'string\' ? to : JSON.stringify(to)"><slot /></a>' } }
    }
  })
  await flushPromises()
  return wrapper
}

describe('Welcome', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    teacher.store = reactive({ groupsInCurrentOrganization: [], ensureLoaded: vi.fn(async () => {}) })
    flags.off = []
    subscription.current = null
    organization.personal = false
    challenges.list.mockResolvedValue({ challenges: [], next_publish_at: null })
  })

  it('offers to resume the lab started last, at its step', async () => {
    const wrapper = await openPage([lab('older'), lab('latest')], [underWay('older', { resume_mode: 'paused' }), underWay('latest', { started_at: '2026-12-15T10:00:00Z' })])

    const resume = wrapper.get('[data-testid="welcome-resume"]')
    const board = resume.get('[data-testid="welcome-resume-current"]')
    expect(board.text()).toContain('latest')
    expect(board.text()).toContain('Étape 4 sur 12')
    expect(board.get('a').attributes('href')).toBe('/terminal-session/t-latest')
    expect(resume.find('[data-testid="welcome-resume-other"]').exists(), 'the column beside the promise holds the billboard alone').toBe(false)
    const othersSection = wrapper.get('[data-testid="welcome-others"]')
    expect(othersSection.get('h2').text()).toBe('Vos autres labs en cours')
    expect(wrapper.get('.labinux-welcome-top').element.nextElementSibling).toBe(othersSection.element)
    const others = othersSection.findAll('[data-testid="welcome-resume-other"]')
    expect(others.map(other => other.attributes('href'))).toEqual(['/terminal-session/t-older'])
    expect(others[0].get('.labinux-poster-tag').text()).toBe('En pause')
    expect(board.classes()).toContain('labinux-billboard--compact')
    expect(others[0].classes()).toContain('labinux-poster--compact')
  })

  it('says the lab started last is to restart when its machine is gone', async () => {
    const wrapper = await openPage([lab('latest')], [underWay('latest', { resume_mode: 'rebuild', completed_steps: 4 })])

    const board = wrapper.get('[data-testid="welcome-resume-current"]')
    expect(board.text()).toContain('À relancer')
    expect(board.text()).not.toContain('Étape 5 sur')
    expect(board.get('button').text()).toBe("Reprendre à l'étape 5")
  })

  it('puts the lab under way beside the promise, before the classes', async () => {
    const wrapper = await openPage([lab('latest')], [underWay('latest')])

    const promise = wrapper.get('.labinux-promise')
    expect(promise.element.nextElementSibling?.getAttribute('data-testid')).toBe('welcome-resume')
  })

  it('loads the labs again when the language changes, so their titles follow it', async () => {
    const wrapper = await openPage([lab('fresh', { title: 'Le disque est plein' })])
    api.listScenarios.mockResolvedValue([lab('fresh', { title: 'The disk is full' })])

    i18n.global.locale.value = 'en'
    await flushPromises()

    expect(wrapper.get('[data-testid="welcome-discover-lab"] .labinux-poster-title').text()).toBe('The disk is full')
  })

  it('has nothing to resume when no lab is under way', async () => {
    const wrapper = await openPage([lab('shell')], [run('shell')])

    expect(wrapper.find('[data-testid="welcome-resume"]').exists()).toBe(false)
  })

  it('lists the classes the person learns in, and the ones they teach', async () => {
    teacher.store.groupsInCurrentOrganization = [
      { group_id: 'taught', name: 'taught', display_name: 'BTS SIO', organization_id: 'org-here', caller_role: 'owner', is_active: true, is_expired: false, member_count: 4, learner_count: 3 },
      { group_id: 'old', name: 'old', display_name: 'Ancienne', organization_id: 'org-here', caller_role: 'owner', is_active: false, archived_at: '2026-01-01T00:00:00Z', is_expired: false }
    ]
    const wrapper = await openPage([lab('one', inClass('a', 'Linux')), lab('two', inClass('a', 'Réseaux')), lab('three', inClass('b'))], [run('one')])

    const classes = wrapper.get('[data-testid="welcome-classes"]').findAll('[data-testid="welcome-class"]')
    expect(classes.map(card => [card.get('.labinux-poster-title').text(), card.attributes('href')])).toEqual([
      ['Classe a', '/labs?class=a'],
      ['Classe b', '/labs?class=b'],
      ['BTS SIO', '/classes/taught/live']
    ])
    expect(classes[0].text()).toContain('1 lab terminé sur 2')
  })

  it('says when the person\'s classes are in another organization', async () => {
    const wrapper = await openPage([lab('rogue')])

    expect(wrapper.find('[data-testid="classes-elsewhere"]').exists()).toBe(true)
  })

  it('has no classes section for someone with no class', async () => {
    const wrapper = await openPage([lab('rogue')])

    expect(teacher.store.ensureLoaded).toHaveBeenCalled()
    expect(wrapper.find('[data-testid="welcome-classes"]').exists()).toBe(false)
  })

  it('invites to the labs open to all that the person has never run', async () => {
    const wrapper = await openPage(
      [lab('fresh'), lab('played'), lab('given-up'), lab('assigned', inClass('a'))],
      [run('played'), run('given-up', { status: 'abandoned', completed_at: undefined })]
    )

    const discovered = wrapper.get('[data-testid="welcome-discover"]').findAll('[data-testid="welcome-discover-lab"]')
    expect(discovered.map(poster => poster.get('.labinux-poster-title').text())).toEqual(['fresh'])
  })

  it('offers to play again the labs open to all that were finished or given up', async () => {
    const wrapper = await openPage(
      [lab('fresh'), lab('played'), lab('given-up'), lab('going')],
      [run('played', { grade: 81.4 }), run('given-up', { status: 'abandoned', completed_at: undefined }), underWay('going')]
    )

    const replays = wrapper.get('[data-testid="welcome-replay"]').findAll('[data-testid="welcome-replay-lab"]')
    expect(replays.map(poster => poster.get('.labinux-poster-title').text())).toEqual(['played', 'given-up'])
    expect(replays[0].text()).toContain('Terminé le 10/12/2026 · note 81 %')
    expect(replays[1].text()).toContain('vous avez abandonné votre dernier essai')
  })

  it('starts a lab again from its replay poster', async () => {
    api.launchScenario.mockResolvedValue({ scenario_session_id: 'new', terminal_session_id: 't-new', status: 'active' })
    const wrapper = await openPage([lab('played')], [run('played')])

    await wrapper.get('[data-testid="welcome-replay-lab"] button').trigger('click')

    expect(api.launchScenario).toHaveBeenCalledWith('played', expect.objectContaining({ organization_id: 'org-here' }))
  })

  it('has nothing to play again when no open lab was played', async () => {
    const wrapper = await openPage([lab('fresh')])

    expect(wrapper.find('[data-testid="welcome-replay"]').exists()).toBe(false)
  })

  it('says how hard and how long each lab is, beginner labs first, then the shortest', async () => {
    const wrapper = await openPage([
      lab('hard', { difficulty: 'advanced', estimated_time_minutes: 30 }),
      lab('long', { difficulty: 'beginner', estimated_time_minutes: 90 }),
      lab('short', { difficulty: 'beginner', estimated_time_minutes: 45 }),
      lab('unknown', { step_count: 0 })
    ])

    const posters = wrapper.findAll('[data-testid="welcome-discover-lab"]')
    expect(posters.map(poster => poster.get('.labinux-poster-title').text())).toEqual(['short', 'long', 'hard', 'unknown'])
    expect(posters.map(poster => poster.get('.labinux-poster-tag').text())).toEqual(['Débutant · 45 min', 'Débutant · 1 h 30', 'Avancé · 30 min', 'Lab'])
  })

  it('names a lab\'s tags under its title, first tag first, in the first tag\'s colours, and keeps the whole difficulty tag', async () => {
    const tags = [{ key: 'network', name: 'Réseau', color: 'violet' }, { key: 'linux', name: 'Linux et shell', color: 'green' }]
    const wrapper = await openPage([lab('ping', { tags, difficulty: 'beginner', estimated_time_minutes: 45 }), lab('plain', { difficulty: 'beginner', estimated_time_minutes: 90 })])

    const [poster, plain] = wrapper.findAll('[data-testid="welcome-discover-lab"]')
    expect(poster.get('.labinux-poster-tag').text()).toBe('Débutant · 45 min')
    expect(poster.get('.labinux-poster-tags').text()).toBe('Réseau · Linux et shell')
    expect(plain.get('.labinux-poster-tags').text(), 'the line stays, so the posters keep one size').toBe('')
    expect(poster.get('.labinux-poster-art').attributes('style')).toContain(`--poster-bg: ${labPalette({ id: 'ping', scenario: { tags } }).bg}`)
  })

  it.each([
    ['in an organization', false, ['Lab public', 'Lab public']],
    ['in a personal space', true, []]
  ])('tags the labs open to all as public %s', async (_where, personal, tags) => {
    organization.personal = personal
    const wrapper = await openPage([lab('fresh'), lab('played')], [run('played')])

    expect(wrapper.findAll('[data-testid="welcome-public-lab"]').map(tag => tag.text())).toEqual(tags)
  })

  it('says what each lab is about, in the language it would start in', async () => {
    const wrapper = await openPage(
      [lab('fresh', { available_locales: ['en', 'fr'], localised_text: { fr: { description: 'Réparez un disque plein' }, en: { description: 'Fix a full disk' } } }), lab('played')],
      [run('played'), underWay('going')]
    )

    expect(wrapper.get('[data-testid="welcome-discover-lab"] .labinux-poster-description').text()).toBe('Réparez un disque plein')
    expect(wrapper.get('[data-testid="welcome-replay-lab"] .labinux-poster-description').text()).toBe('À propos de played')
  })

  it('launches a lab from its poster', async () => {
    api.launchScenario.mockResolvedValue({ scenario_session_id: 'new', terminal_session_id: 't-new', status: 'active' })
    const wrapper = await openPage([lab('fresh')])

    await wrapper.get('[data-testid="welcome-discover-lab"] button').trigger('click')

    expect(api.launchScenario).toHaveBeenCalledWith('fresh', expect.objectContaining({ organization_id: 'org-here' }))
  })

  it.each([
    ['discover', [lab('servers', { launchable: false, block_reason: 'needs_paid_plan' })], []],
    ['replay', [lab('servers', { launchable: false, block_reason: 'needs_paid_plan' })], [run('servers')]]
  ])('opens why a free plan cannot run a lab, with the way to the plans, on the %s poster', async (section, labs, runs) => {
    const wrapper = await openPage(labs, runs)

    const poster = wrapper.get(`[data-testid="welcome-${section}-lab"]`)
    // The few words fit the poster; a tap, not a hover, opens the sentence, so a phone reads it too.
    const refusal = poster.get('.labinux-poster-action [data-testid="lab-refusal"]')
    expect(refusal.element.tagName).toBe('BUTTON')
    expect(refusal.text()).toBe('Offre payante')
    expect(refusal.attributes('aria-expanded')).toBe('false')
    expect(poster.text()).not.toContain('Ce lab a besoin')

    await refusal.trigger('click')

    const full = poster.get('[data-testid="lab-refusal-full"]')
    expect(full.text()).toContain('Ce lab a besoin d\'une machine sur nos serveurs.')
    expect(full.get('a').text()).toBe('Voir les offres ›')
    expect(full.get('a').attributes('href')).toBe(JSON.stringify(plansFor('servers')))
    expect(refusal.attributes('aria-expanded')).toBe('true')

    await full.get('[data-testid="lab-refusal-close"]').trigger('click')
    expect(poster.find('[data-testid="lab-refusal-full"]').exists()).toBe(false)
  })

  it('offers no plans to a learner whose plan comes from an organization', async () => {
    subscription.current = { subscription_type: 'assigned' }
    const wrapper = await openPage([lab('servers', { launchable: false, block_reason: 'needs_paid_plan' })])

    const poster = wrapper.get('[data-testid="welcome-discover-lab"]')
    await poster.get('[data-testid="lab-refusal"]').trigger('click')
    expect(poster.get('[data-testid="lab-refusal-full"]').find('a').exists()).toBe(false)
  })

  it('says why a lab cannot start, and offers no launch', async () => {
    const wrapper = await openPage([lab('big', { launchable: false, block_reason: 'size_over_plan' })])

    const poster = wrapper.get('[data-testid="welcome-discover-lab"]')
    expect(poster.get('[data-testid="lab-refusal"]').text()).toBe('Dépasse votre offre')
    expect(poster.find('.labinux-poster-action button:not([data-testid="lab-refusal"])').exists()).toBe(false)
    await poster.get('[data-testid="lab-refusal"]').trigger('click')
    expect(poster.get('[data-testid="lab-refusal-full"]').text()).toContain('Les machines de ce lab demandent ensemble plus que ce que permet votre offre.')
  })

  it('tells a free account the open labs appear here, without a trainer', async () => {
    subscription.current = { subscription_type: 'personal', subscription_plan: { local_machines: 'browser_only' } }
    const wrapper = await openPage([lab('admin-only', { admin_only: true })])

    const empty = wrapper.get('[data-testid="welcome-empty"]').text()
    expect(empty).toContain('Aucun lab pour l\'instant')
    expect(empty).toContain('Les labs ouverts à tous apparaissent ici.')
    expect(empty).not.toContain('formateur')
  })

  it('asks for the plan when nothing has loaded it yet, and not again', async () => {
    await openPage([lab('rogue')])
    expect(subscription.load).toHaveBeenCalledTimes(1)

    subscription.load.mockClear()
    subscription.current = { subscription_type: 'personal' }
    await openPage([lab('rogue')])
    expect(subscription.load).not.toHaveBeenCalled()
  })

  it.each([
    ['a free account', { subscription_type: 'personal', subscription_plan: { local_machines: 'browser_only' } }, true],
    ['a paid plan', { subscription_type: 'personal', subscription_plan: { local_machines: 'allowed' } }, false],
    ['a plan an organization gives', { subscription_type: 'assigned', subscription_plan: { local_machines: 'browser_only' } }, false]
  ])('asks whether they train learners: %s', async (_who, current, shown) => {
    subscription.current = current
    const wrapper = await openPage([lab('rogue')])

    const card = wrapper.find('[data-testid="welcome-trainers"]')
    expect(card.exists()).toBe(shown)
    if (shown) {
      expect(card.text()).toContain('Vous formez des apprenants')
      expect(card.get('a').attributes('href')).toBe(JSON.stringify(plansFor('classes')))
    }
  })

  it('says so when there is nothing to resume, to join or to discover', async () => {
    const wrapper = await openPage([lab('admin-only', { admin_only: true })])

    expect(wrapper.get('[data-testid="welcome-empty"]').text()).toContain('Rien de nouveau pour le moment')

    await wrapper.get('[data-testid="welcome-empty"] button').trigger('click')
    expect(router.push).toHaveBeenCalledWith('/labs')
  })

  it('shows the labs the organization gives outside any class beside the classes', async () => {
    const wrapper = await openPage([lab('org-wide', { assignments: [{ course_name: '' }] })])

    const classes = wrapper.get('[data-testid="welcome-classes"]').findAll('[data-testid="welcome-class"]')
    expect(classes.map(card => card.get('.labinux-poster-title').text())).toEqual(['Labs de votre organisation'])
  })

  it('does not ask for the classes taught when classes are switched off', async () => {
    flags.off = ['class_groups']
    await openPage([lab('rogue')])

    expect(teacher.store.ensureLoaded).not.toHaveBeenCalled()
  })

  it('reminds of the challenges at the bottom, the newest one first, while a lab is under way', async () => {
    challenges.list.mockResolvedValue({ challenges: [challenge(7), challenge(6)], next_publish_at: null })
    const wrapper = await openPage([lab('rogue')], [underWay('rogue')])

    const section = wrapper.get('[data-testid="welcome-challenges"]')
    expect(section.text()).toContain('Envie d\'un défi')
    expect(section.text()).toContain('Un nouveau défi sort chaque semaine.')
    expect(section.findAll('a').map(link => link.attributes('href'))).toEqual(['/challenges/7?start=1', '/challenges'])
    expect(wrapper.findAll('section').at(-1)!.attributes('data-testid')).toBe('welcome-challenges')
  })

  it('shows this week\'s challenge beside the promise when no lab is under way, and not again at the bottom', async () => {
    challenges.list.mockResolvedValue({ challenges: [challenge(7), challenge(6)], next_publish_at: null })
    const wrapper = await openPage([lab('rogue')])

    const top = wrapper.get('.labinux-promise').element.nextElementSibling!
    expect(top.getAttribute('data-testid')).toBe('welcome-challenges')
    expect([...top.querySelectorAll('a')].map(link => link.getAttribute('href'))).toEqual(['/challenges/7?start=1', '/challenges'])
    expect(top.querySelector('.labinux-billboard--compact')).not.toBeNull()
    expect(top.querySelector('.labinux-billboard-window'), 'no drawn terminal beside the promise').toBeNull()
    expect(wrapper.findAll('[data-testid="welcome-challenges"]')).toHaveLength(1)
  })

  it('leaves the column beside the promise empty while the labs load, so nothing takes its place and then leaves it', async () => {
    challenges.list.mockResolvedValue({ challenges: [challenge(7)], next_publish_at: null })
    api.listScenarios.mockReturnValue(new Promise(() => {}))
    api.getMyScenarioSessions.mockReturnValue(new Promise(() => {}))
    const wrapper = mount(Welcome, { global: { plugins: [i18n], stubs: { ScenarioProvisioningOverlay: true, ClassesElsewhereNotice: true } } })
    await flushPromises()

    expect(wrapper.get('.labinux-promise').element.nextElementSibling).toBeNull()
  })

  it.each([
    ['there is no challenge', () => challenges.list.mockResolvedValue({ challenges: [], next_publish_at: null })],
    ['the challenges cannot be loaded', () => challenges.list.mockRejectedValue(new Error('down'))]
  ])('leaves the reminder out when %s', async (_case, arrange) => {
    arrange()
    const wrapper = await openPage([lab('rogue')])

    expect(wrapper.find('[data-testid="welcome-challenges"]').exists()).toBe(false)
  })
})

