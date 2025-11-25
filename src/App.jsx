import { useState, useEffect, useCallback } from "react";
import {
  ReactFlow,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  Handle,
  Position,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import dagre from "dagre";

// Custom Node Component dengan handle di kiri dan kanan
function CustomNode({ data }) {
  return (
    <div
      style={{
        padding: "12px 16px",
        borderRadius: "8px",
        border: "2px solid #d1d5db",
        background:
          data.status === "SUCCESS"
            ? "#ecfdf5"
            : data.status === "CREATED"
            ? "#fef3c7"
            : "#fff",
        minWidth: "150px",
        position: "relative",
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{
          background: "#3b82f6",
          width: "10px",
          height: "10px",
          left: "-5px",
        }}
      />

      <div
        style={{
          fontWeight: "600",
          fontSize: "14px",
          marginBottom: "4px",
        }}
      >
        {data.label}
      </div>

      {data.type && (
        <div
          style={{
            fontSize: "11px",
            color: "#6b7280",
            textTransform: "uppercase",
          }}
        >
          {data.type}
        </div>
      )}

      {data.status && (
        <div
          style={{
            fontSize: "10px",
            marginTop: "4px",
            padding: "2px 6px",
            borderRadius: "4px",
            display: "inline-block",
            background:
              data.status === "SUCCESS"
                ? "#10b981"
                : data.status === "CREATED"
                ? "#f59e0b"
                : "#6b7280",
            color: "white",
          }}
        >
          {data.status}
        </div>
      )}

      <Handle
        type="source"
        position={Position.Right}
        style={{
          background: "#10b981",
          width: "10px",
          height: "10px",
          right: "-5px",
        }}
      />
    </div>
  );
}

const nodeTypes = {
  custom: CustomNode,
};

// Dummy data sebagai fallback
const defaultGraphData = {
  data: {
    nodes: [
      {
        id: "n1",
        name: "Database Source",
        type: "mssql",
        status: "SUCCESS",
        image_url: "Types=mssql.png",
      },
      {
        id: "n2",
        name: "Dataset 1",
        type: "dataset",
        status: "SUCCESS",
        image_url: "Types=dataset.png",
      },
      {
        id: "n3",
        name: "Dataset 2",
        type: "dataset",
        status: "CREATED",
        image_url: "Types=dataset.png",
      },
    ],
    edges: [
      ["n1", "n2"],
      ["n1", "n3"],
    ],
  },
};

// Fungsi transform dari JSON ke format ReactFlow
function transformToReactFlowFormat(apiResponse) {
  // Ekstrak data dari response
  const graphData = apiResponse.data || apiResponse;

  const nodes = graphData.nodes.map((node) => ({
    id: node.id,
    type: "custom",
    position: { x: 0, y: 0 },
    data: {
      label: node.name || node.id,
      type: node.type,
      status: node.status,
      imageUrl: node.image_url,
    },
  }));

  // Transform edges dari format array ke object
  const edges = graphData.edges.map((edge, index) => ({
    id: `${edge[0]}-${edge[1]}-${index}`,
    source: edge[0],
    target: edge[1],
  }));

  return { nodes, edges };
}

export default function App() {
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [jsonInput, setJsonInput] = useState("");
  const [error, setError] = useState(null);
  const [isGraphVisible, setIsGraphVisible] = useState(false);
  const [showInput, setShowInput] = useState(true);

  // Fungsi bantu untuk auto layout
  function getLayoutedElements(nodes, edges) {
    const g = new dagre.graphlib.Graph();
    g.setDefaultEdgeLabel(() => ({}));
    g.setGraph({ rankdir: "LR" }); // LR = Left to Right (horizontal)

    nodes.forEach((node) => g.setNode(node.id, { width: 150, height: 50 }));
    edges.forEach((edge) => g.setEdge(edge.source, edge.target));

    dagre.layout(g);

    const layoutedNodes = nodes.map((node) => {
      const { x, y } = g.node(node.id);
      return {
        ...node,
        position: { x, y },
        data: { label: node.data?.label || node.label || node.id },
      };
    });

    return { nodes: layoutedNodes, edges };
  }

  // Proses data graph
  const processGraphData = (graphData) => {
    try {
      const { nodes, edges } = transformToReactFlowFormat(graphData);
      const { nodes: layoutedNodes, edges: layoutedEdges } =
        getLayoutedElements(nodes, edges);
      setNodes(layoutedNodes);
      setEdges(layoutedEdges);
      setIsGraphVisible(true);
      setShowInput(false);
      setError(null);
    } catch (err) {
      setError("Gagal memproses data graph: " + err.message);
    }
  };

  // Handler untuk visualisasi JSON
  const handleVisualize = () => {
    try {
      const jsonData = JSON.parse(jsonInput);
      processGraphData(jsonData);
    } catch (err) {
      setError("Format JSON tidak valid: " + err.message);
    }
  };

  // Load default data
  const loadDefaultData = () => {
    const defaultJson = JSON.stringify(defaultGraphData, null, 2);
    setJsonInput(defaultJson);
    processGraphData(defaultGraphData);
  };

  // Reset untuk input baru
  const handleReset = () => {
    setShowInput(true);
    setIsGraphVisible(false);
    setJsonInput("");
    setError(null);
  };

  const onNodesChange = useCallback(
    (changes) =>
      setNodes((nodesSnapshot) => applyNodeChanges(changes, nodesSnapshot)),
    []
  );

  const onEdgesChange = useCallback(
    (changes) =>
      setEdges((edgesSnapshot) => applyEdgeChanges(changes, edgesSnapshot)),
    []
  );

  const onConnect = useCallback(
    (params) => setEdges((edgesSnapshot) => addEdge(params, edgesSnapshot)),
    []
  );

  const onNodeClick = useCallback(
    (_, clickedNode) => {
      const clickedId = clickedNode.id;

      setEdges((eds) =>
        eds.map((e) => ({
          ...e,
          style:
            e.source === clickedId
              ? { stroke: "#f59e0b", strokeWidth: 3 }
              : { stroke: "#999", strokeWidth: 1 },
        }))
      );

      setNodes((nds) =>
        nds.map((n) => {
          if (n.id === clickedId) {
            return {
              ...n,
              style: { border: "2px solid #f59e0b", background: "#fef3c7" },
            };
          }

          const isTarget = edges.some(
            (e) => e.source === clickedId && e.target === n.id
          );

          if (isTarget) {
            return {
              ...n,
              style: { border: "2px solid #f59e0b", background: "#fef9c3" },
            };
          }

          return {
            ...n,
            style: { border: "1px solid #ccc", background: "#fff" },
          };
        })
      );
    },
    [edges]
  );

  const onPaneClick = useCallback(() => {
    setNodes((nds) =>
      nds.map((n) => ({
        ...n,
        style: { border: "1px solid #ccc", background: "#fff" },
      }))
    );
    setEdges((eds) =>
      eds.map((e) => ({
        ...e,
        style: { stroke: "#999", strokeWidth: 1 },
      }))
    );
  }, []);

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "15px 20px",
          background: "#1f2937",
          color: "white",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <h2 style={{ margin: 0, fontSize: "20px", fontWeight: "600" }}>
          📊 Graph Visualizer
        </h2>

        {isGraphVisible && (
          <button
            onClick={handleReset}
            style={{
              padding: "8px 16px",
              background: "#3b82f6",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: "500",
            }}
          >
            🔄 Input JSON Baru
          </button>
        )}
      </div>

      {/* Input Area */}
      {showInput && (
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            padding: "30px",
            background: "#f9fafb",
          }}
        >
          <div
            style={{
              maxWidth: "800px",
              margin: "0 auto",
              width: "100%",
            }}
          >
            <h3 style={{ marginTop: 0, color: "#1f2937" }}>
              Paste JSON Graph Data
            </h3>

            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder={`Contoh format:\n{\n  "data": {\n    "nodes": [\n      {\n        "id": "n1",\n        "name": "Database",\n        "type": "mssql",\n        "status": "SUCCESS"\n      }\n    ],\n    "edges": [\n      ["source_id", "target_id"]\n    ]\n  }\n}`}
              style={{
                width: "100%",
                height: "300px",
                padding: "15px",
                fontSize: "14px",
                fontFamily: "monospace",
                border: "2px solid #d1d5db",
                borderRadius: "8px",
                resize: "vertical",
                marginBottom: "15px",
              }}
            />

            {error && (
              <div
                style={{
                  padding: "12px",
                  background: "#fee2e2",
                  color: "#dc2626",
                  borderRadius: "6px",
                  marginBottom: "15px",
                  fontSize: "14px",
                }}
              >
                ✗ {error}
              </div>
            )}

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={handleVisualize}
                disabled={!jsonInput.trim()}
                style={{
                  padding: "10px 20px",
                  background: jsonInput.trim() ? "#10b981" : "#9ca3af",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: jsonInput.trim() ? "pointer" : "not-allowed",
                  fontSize: "15px",
                  fontWeight: "600",
                }}
              >
                ✨ Visualisasi Graph
              </button>

              <button
                onClick={loadDefaultData}
                style={{
                  padding: "10px 20px",
                  background: "#6366f1",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "15px",
                  fontWeight: "500",
                }}
              >
                📝 Load Contoh Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Graph Area */}
      {isGraphVisible && (
        <div style={{ flex: 1, position: "relative" }}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onPaneClick={onPaneClick}
            fitView
          />
        </div>
      )}
    </div>
  );
}
