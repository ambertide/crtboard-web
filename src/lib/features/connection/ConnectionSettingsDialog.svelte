<script lang="ts">
  import { ServiceLocator } from '#lib/classes/ServiceLocator.svelte.ts';
  import Button from '#lib/components/Button.svelte';
  import Dialog from '#lib/components/Dialog.svelte';
  import ConnectionSection from './ConnectionSection.svelte';
  let locator = $derived(ServiceLocator.locator());
</script>

<Dialog
  onPrimary={() => {}}
  onSecondary={() => {}}
>
  <section>
    <h1>Connection Settings</h1>
    <ConnectionSection />
    {#if locator.service('server').selectedServer}
      CONNECTION ESTABLISHED!
    {/if}
  </section>
  {#snippet opener(onOpenerPress)}
    <Button onclick={onOpenerPress}>CONNECTION SETTINGS</Button>
  {/snippet}
  {#snippet secondary(onclick)}
    <Button variant="delete" compact={false} {onclick}>Close</Button>
  {/snippet}
  {#snippet primary(onclick)}
      <Button variant="default" compact={false} {onclick}>Console.log</Button>
  {/snippet}
</Dialog>
