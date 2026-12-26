<script lang="ts">
  import Button from '#lib/components/Button.svelte';
  import { ServiceLocator } from '#lib/classes/ServiceLocator.svelte.ts';
  import Dashboard from '#lib/features/dashboard/Dashboard.svelte';
  import DebugPanel from '#lib/features/debug/DebugPanel.svelte';
  import ConnectionSettingsDialog from '#lib/features/connection/ConnectionSettingsDialog.svelte';

  let canvas: HTMLCanvasElement | null = $state(null);
  let locator = $derived(canvas ? ServiceLocator.init(canvas) : null);

  const onConnectionSettingsSave = (p: { git: { trackedRepos: string[] } }) => {
    locator?.service('server').setSelectedGitRepos(p.git.trackedRepos);
  };
</script>

<Dashboard bind:canvas={canvas}></Dashboard>

{#if locator}
  <DebugPanel serviceLocator={locator}/>
  <ConnectionSettingsDialog onSave={onConnectionSettingsSave}/>
{/if}

{#if locator?.transmissionState.isConnected}
  <Button variant="delete">Disconnect</Button>
{:else}
  <Button onclick={() => {
    locator?.startStreaming();
  }}>Connect</Button>
{/if}
