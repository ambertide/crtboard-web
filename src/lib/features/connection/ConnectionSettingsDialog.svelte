<script lang="ts">
  import { ServiceLocator } from '#lib/classes/ServiceLocator.svelte.ts';
  import Button from '#lib/components/Button.svelte';
  import Dialog from '#lib/components/Dialog.svelte';
  import ConnectionSection from './ConnectionSection.svelte';
  const locator = ServiceLocator.locator();
  let serverSelected = $state(locator.service('server').selectedServer !== '');

  const autoCollectedSync = (s: string) => serverSelected = s !== '';

  $effect(() => {
    locator.service('server').registerOnSelectedServerChange(autoCollectedSync);
  });
</script>

<Dialog
  onPrimary={() => {}}
  onSecondary={() => {}}
>
  <section>
    <h1>Connection Settings</h1>
    <ConnectionSection />
    {#if serverSelected}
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
