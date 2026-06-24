export interface DatasetTemplate {
  id: string;
  name: string;
  description: string;
  options: {
    compression: string;
    sync: string;
    atime: string;
    acltype: string;
    comments: string;
  };
}

export const datasetTemplates: DatasetTemplate[] = [
  {
    id: "general",
    name: "General",
    description: "Balanced defaults for mixed file storage.",
    options: {
      compression: "LZ4",
      sync: "STANDARD",
      atime: "ON",
      acltype: "NFSV4",
      comments: "Created from General template",
    },
  },
  {
    id: "media",
    name: "Media",
    description: "Large sequential files; compression off for speed.",
    options: {
      compression: "OFF",
      sync: "STANDARD",
      atime: "OFF",
      acltype: "NFSV4",
      comments: "Created from Media template",
    },
  },
  {
    id: "backup",
    name: "Backup",
    description: "High compression for infrequently accessed data.",
    options: {
      compression: "ZSTD",
      sync: "STANDARD",
      atime: "OFF",
      acltype: "NFSV4",
      comments: "Created from Backup template",
    },
  },
  {
    id: "sync",
    name: "Sync / Documents",
    description: "Safer sync for small frequently updated files.",
    options: {
      compression: "LZ4",
      sync: "ALWAYS",
      atime: "ON",
      acltype: "NFSV4",
      comments: "Created from Sync template",
    },
  },
];

export function getDatasetTemplate(id: string): DatasetTemplate | undefined {
  return datasetTemplates.find((template) => template.id === id);
}
