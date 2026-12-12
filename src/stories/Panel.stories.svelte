<script module>
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import Panel from '#lib/components/Panel.svelte';
  import { fn } from 'storybook/test';

  // More on how to set up stories at: https://storybook.js.org/docs/writing-stories
  const { Story } = defineMeta({
    title: 'Components/Panel',
    component: Panel,
    tags: ['autodocs'],
    argTypes: {
      compact: { type: 'boolean' },
    },
    args: {
      onclick: fn(),
    },
  });
</script>

<!-- Panels are container components which are useful to
 contain stuff that should sit flush with the page compared
 to a dialog, in addition they should be used for ephemeral
 data. Panels have an 8px padding by default -->
<Story name="Default" args={{ noPadding: false }}>
    <h1 class="text-heading-md">Some panel</h1>
    <p class="text-body-md">You should always have a h tag in a panel since it is a section</p>
</Story>
