<script lang="ts">
    import IconEraser from '#lib/assets/icons/IconEraser.svelte';
  import IconFloppyDisk from '#lib/assets/icons/IconFloppyDisk.svelte';
import { ServiceLocator } from '#lib/classes/ServiceLocator.svelte.ts';
  import Button from '#lib/components/Button.svelte';
  import Dialog from '#lib/components/Dialog.svelte';
  import ConnectionSection from './ConnectionSection.svelte';
  import GitSection from './GitSection.svelte';
  const locator = ServiceLocator.locator();
  let serverSelected = $state(locator.service('server').selectedServer !== '');

  interface Props {
    onSave: (p: {
      git: {
        trackedRepos: string[]
      }
    }) => void
  }

  const onServerChange = (s: string) => serverSelected = s !== '';

  let firstRepo = $state('');
  let secondRepo = $state('');

  $effect(() => {
    locator.service('server').registerOnSelectedServerChange(onServerChange);
  });

  const { onSave }: Props = $props();

  const onClickSave = () => {
    onSave({
      git: {
        trackedRepos: [firstRepo, secondRepo],
      },
    });
  };

  const onReset = () => {
    firstRepo = '';
    secondRepo = '';
  };
</script>

<Dialog
  onPrimary={() => {}}
  onSecondary={() => {}}
>
  <section class="flex flex-col gap-3">
    <h1 class="text-heading-size-md">Connection Settings</h1>
    <ConnectionSection />
    {#if serverSelected}
      <GitSection bind:firstRepo={firstRepo} bind:secondRepo={secondRepo} />
    {/if}
  </section>
  {#snippet opener(onOpenerPress)}
    <Button onclick={onOpenerPress}>CONNECTION SETTINGS</Button>
  {/snippet}
  {#snippet secondary(onclick)}
    <Button variant="delete" compact={true} onclick={() => {
      onReset();
      onclick();
    }}><IconEraser /></Button>
  {/snippet}
  {#snippet primary(onclick)}
      <Button variant="default" compact onclick={() => {
        onClickSave();
        onclick();
      }}><IconFloppyDisk /></Button>
  {/snippet}
</Dialog>
