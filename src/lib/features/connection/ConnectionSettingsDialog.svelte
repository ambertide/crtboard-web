<script lang="ts">
  import { ServiceLocator } from '#lib/classes/ServiceLocator.svelte.ts';
  import Button from '#lib/components/Button.svelte';
  import Dialog from '#lib/components/Dialog.svelte';
  import ConnectionSection from './ConnectionSection.svelte';
    import GitSection from './GitSection.svelte';
  const locator = ServiceLocator.locator();
  let serverSelected = $state(locator.service('server').selectedServer !== '');

  const onChange = (s: string) => serverSelected = s !== '';

  let firstRepo = $state('');
  let secondRepo = $state('');

  $effect(() => {
    locator.service('server').registerOnSelectedServerChange(onChange);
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
      <GitSection bind:firstRepo={firstRepo} bind:secondRepo={secondRepo} />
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
