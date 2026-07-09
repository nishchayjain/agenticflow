export interface FlowNode {
  id: string;
  type: string;
  data: any;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
}

export interface FlowGraph {
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export class GraphSolver {
  private adjacencyList: Map<string, string[]> = new Map();
  private inDegree: Map<string, number> = new Map();
  private nodesMap: Map<string, FlowNode> = new Map();

  constructor(private graph: FlowGraph) {
    // Initialize maps
    for (const node of graph.nodes) {
      this.adjacencyList.set(node.id, []);
      this.inDegree.set(node.id, 0);
      this.nodesMap.set(node.id, node);
    }

    // Build graph dependencies (source -> target means target depends on source)
    for (const edge of graph.edges) {
      if (this.adjacencyList.has(edge.source) && this.adjacencyList.has(edge.target)) {
        this.adjacencyList.get(edge.source)!.push(edge.target);
        this.inDegree.set(edge.target, this.inDegree.get(edge.target)! + 1);
      }
    }
  }

  // Detects cycles using DFS to prevent execution lockups
  public hasCycle(): boolean {
    const visited = new Set<string>();
    const recStack = new Set<string>();

    const dfs = (nodeId: string): boolean => {
      if (recStack.has(nodeId)) return true;
      if (visited.has(nodeId)) return false;

      visited.add(nodeId);
      recStack.add(nodeId);

      const neighbors = this.adjacencyList.get(nodeId) || [];
      for (const neighbor of neighbors) {
        if (dfs(neighbor)) return true;
      }

      recStack.delete(nodeId);
      return false;
    };

    for (const node of this.graph.nodes) {
      if (dfs(node.id)) return true;
    }

    return false;
  }

  // Performs topological sorting using Kahn's algorithm
  public getExecutionOrder(): FlowNode[] {
    if (this.hasCycle()) {
      throw new Error('Cyclic dependency detected! Workflows must be Directed Acyclic Graphs (DAG).');
    }

    const order: FlowNode[] = [];
    const queue: string[] = [];
    const inDegreeCopy = new Map(this.inDegree);

    // Queue nodes with 0 dependencies
    for (const [nodeId, degree] of inDegreeCopy.entries()) {
      if (degree === 0) {
        queue.push(nodeId);
      }
    }

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const node = this.nodesMap.get(currentId);
      if (node) {
        order.push(node);
      }

      const neighbors = this.adjacencyList.get(currentId) || [];
      for (const neighbor of neighbors) {
        const newDegree = inDegreeCopy.get(neighbor)! - 1;
        inDegreeCopy.set(neighbor, newDegree);
        if (newDegree === 0) {
          queue.push(neighbor);
        }
      }
    }

    return order;
  }
}
