/**
 * The translation key for a refused lab save, '' for the generic message.
 *
 * A lab PATCH answers 409 when it edits the machine of a lab whose machine
 * template is public, frozen or shared (ocf-core scenarioMachineTemplateHook):
 * the machine then changes on the template, or on a copy of it.
 */
export function scenarioSaveErrorKey(err: any): string {
  return err?.response?.status === 409 ? 'scenarioEditor.machineTemplateShared' : ''
}
