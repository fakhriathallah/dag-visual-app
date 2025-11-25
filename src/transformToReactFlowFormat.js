/**
 * Convert raw project JSON into React Flow compatible format
 * @param {Object} rawData - Raw JSON (seperti contoh kamu di atas)
 * @returns {Object} { nodes, edges }
 */
export function transformToReactFlowFormat(rawData) {
  const project = rawData?.data;
  if (!project) return { nodes: [], edges: [] };

  // 1️⃣ Konversi nodes
  const nodes = (project.nodes || []).map((node, index) => ({
    id: node.id,
    type: "custom", // pakai custom node dengan handle kiri-kanan
    position: { x: index * 200, y: 0 }, // posisi awal sederhana (nanti bisa di-layout otomatis)
    data: {
      label: node.name || node.id,
    },
  }));

  // 2️⃣ Konversi edges (karena berupa array [source, target])
  const edges = (project.edges || []).map(([source, target]) => ({
    id: `${source}-${target}`,
    source,
    target,
  }));

  return { nodes, edges };
}
