<script lang="ts">
  import IconPlugAndSocket from '#lib/assets/icons/IconPlugAndSocket.svelte';
  import { ServiceLocator } from '#lib/classes/ServiceLocator.svelte.ts';
  import Dropdown from '#lib/components/Dropdown.svelte';
  const locator = ServiceLocator.locator();
  const availableServers = $derived(await locator.service('server').getAvailable());
  let selectedServer = $state('');

  const autoCollectedSync = (s: string) => {
    selectedServer = s;
    console.log('I selected');
  };

  $effect(() => {
    locator.service('server').registerOnSelectedServerChange(autoCollectedSync);
  });
</script>

<Dropdown
  bind:value={
    () => selectedServer,
    (v) => {
      locator.service('server').selectedServer = v;
    }
  }
  options={availableServers}
  emptyLabel="No Server Selected"
>
  {#snippet selectedIcon()}
    <IconPlugAndSocket></IconPlugAndSocket>
  {/snippet}
  {#snippet emptyIcon()}
    <IconPlugAndSocket></IconPlugAndSocket>
  {/snippet}
</Dropdown>
