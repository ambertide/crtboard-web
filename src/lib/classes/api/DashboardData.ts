type Event = {
  id: string
  type: string
  label: string
  expiresAt: number
  sublabel: string
};

export type Repo = {
  name: string
  branch: string
  openPRs: number
};

export type Column = {
  name: string
  tasks: number
  /** This indicates if counts are daily counts */
  daily: boolean
  type: 'TODO' | 'DONE' | 'IN_PROGRESS' | 'BLOCKED'
};

export type DashboardData = {
  events: Event[]
  git?: {
    repos: Repo[]
  }
  asana?: {
    cols: Column[]
  }
};

type GitRepoAdd = {
  type: 'git/add_repo'
  data: {
    repo: Repo
  }
};

type GitRepoRemove = {
  type: 'git/remove_repo'
  data: {
    name: string
  }
};

type GitBranchSwitch = {
  type: 'git/switch'
  data: {
    name: string
    branch: string
  }
};

type GitOpenPRChange = {
  type: 'git/pr_count_change'
  data: {
    name: string
    newPrCount: number
  }
};

type AsanaTaskCountUpdate = {
  type: 'asana/task_count_update'
  data: {
    columnName: string
    taskCount: number
  }
};

type Ping = {
  type: 'ping'
  data: 'pong'
};

export type DataChangeEvent = Ping | GitRepoAdd | GitRepoRemove | GitBranchSwitch | GitBranchSwitch | GitOpenPRChange | AsanaTaskCountUpdate;
