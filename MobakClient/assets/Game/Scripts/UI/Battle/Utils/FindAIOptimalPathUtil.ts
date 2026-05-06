import { PathwayNode } from "../Enities/PathwayNode";
import { BattleManager } from "../Managers/BattleManager";
import { MathUtil } from "../../../Utils/MathUtil";
import { LogicRenderConvert } from "./LogicRenderConvert";
import { _decorator, instantiate, Node, Component, Vec3, AnimationComponent, Prefab, UITransform, game, director, CameraComponent, Material, Texture2D, sys, Camera, Vec2 } from 'cc';
import { TipsManager } from "../../TipsManager";
/**
 * 日期工具类
 */

// iro add

export function vecAdd(a: Vec2, b: Vec2): Vec2 {
    let result = new Vec2();
    result.set(a.x + b.x, a.y + b.y);
    return result;
}

export function vecSub(a: Vec2, b: Vec2): Vec2 {
    let result = new Vec2();
    result.set(a.x - b.x, a.y - b.y);
    return result;
    // return [a.x - b.x, a.y - b.y];
}

export function vecLength(v: Vec2): number {
    return Math.hypot(v[0], v[1]);
}

export function dot(a: Vec2, b: Vec2): number {
    return a.x*b.x + a.y*b.y;
}

// 2‑D cross product (scalar)
export function cross(a: Vec2, b: Vec2): number {
    return a.x*b.y - a.y*b.x;
}

export function segIntersectsSeg(p: Vec2, q: Vec2,
    a: Vec2, b: Vec2): boolean {

    const o1 = cross(vecSub(q,p), vecSub(a,p));
    const o2 = cross(vecSub(q,p), vecSub(b,p));
    const o3 = cross(vecSub(b,a), vecSub(p,a));
    const o4 = cross(vecSub(b,a), vecSub(q,a));

    // General case
    if ((o1>0 && o2<0 || o1<0 && o2>0) && (o3>0 && o4<0 || o3<0 && o4>0)) return true;

    // Special cases – collinear points on segment
    const onSeg = (r: Vec2, s: Vec2, t: Vec2): boolean => {
        return Math.min(r[0],s[0]) <= t[0] && t[0] <= Math.max(r[0],s[0]) &&
        Math.min(r[1],s[1]) <= t[1] && t[1] <= Math.max(r[1],s[1]);
    };
    if (o1===0 && onSeg(p,q,a)) return true;
    if (o2===0 && onSeg(p,q,b)) return true;
    if (o3===0 && onSeg(a,b,p)) return true;
    if (o4===0 && onSeg(a,b,q)) return true;
    return false;
}

/**
* Returns true iff segment `p–q` intersects polygon `poly`.
* Intersections that touch the boundary are considered colliding.
*/
export function segIntersectsPoly(p: Vec2, q: Vec2, poly: Vec2[]): boolean {
// Quick reject using bounding box
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    for (const v of poly) {
        if (v[0] < minX) minX = v[0];
        if (v[0] > maxX) maxX = v[0];
        if (v[1] < minY) minY = v[1];
        if (v[1] > maxY) maxY = v[1];
    }
    const segMinX = Math.min(p[0],q[0]), segMaxX = Math.max(p[0],q[0]);
    const segMinY = Math.min(p[1],q[1]), segMaxY = Math.max(p[1],q[1]);

    if (segMaxX < minX || segMinX > maxX ||
        segMaxY < minY || segMinY > maxY) {
        return false;   // bounding boxes do not overlap
    }

    for (let i=0;i<poly.length;i++) {
        const a = poly[i];
        const b = poly[(i+1)%poly.length];
        if (segIntersectsSeg(p,q,a,b)) return true;
    }
    return false;
}

//iro end

/**
 * 
 * @param segInfo logic position
 * @param rectNode 
 * @returns 
 */

export function isSegCrossRect(segInfo: any, rectNode: Node) {


  let startVec2 = segInfo[0].clone();
  let endVec2 = segInfo[1].clone();

  // get logic position of rect node from logic position
  let nodeRenderPos = rectNode.worldPosition;
  let nodeLogicPos = new Vec3();
  LogicRenderConvert.RenderToLogic_TwoVec3(nodeLogicPos, nodeRenderPos);

  // get scale info of rect node
  let _half_w = Math.floor(LogicRenderConvert.RenderToLogic_Value(rectNode.scale.x) / 2);
  let _half_h = Math.floor(LogicRenderConvert.RenderToLogic_Value(rectNode.scale.z) / 2);

  // get rotation of rect node
  let nodeRotation = new Vec3();
  rectNode.getRotation().getEulerAngles(nodeRotation);

  let yRadian = MathUtil.getRadianByAngle(360 - nodeRotation.y);


  let X = nodeLogicPos.x * Math.cos(yRadian) + nodeLogicPos.z * Math.sin(yRadian);
  let Z = -nodeLogicPos.x * Math.sin(yRadian) + nodeLogicPos.z * Math.cos(yRadian);

  //Debug.Log("x " + X);
  //Debug.Log("z " + Z);
  nodeLogicPos.x = Math.floor(X);
  nodeLogicPos.z = Math.floor(Z);

  let lx = nodeLogicPos.x - _half_w;
  let by = nodeLogicPos.z - _half_h;
  let rx = nodeLogicPos.x + _half_w;
  let ty = nodeLogicPos.z + _half_h;


  X = startVec2.x * Math.cos(yRadian) + startVec2.y * Math.sin(yRadian);
  Z = -startVec2.x * Math.sin(yRadian) + startVec2.y * Math.cos(yRadian);

  startVec2.x = X;
  startVec2.y = Z;
  X = endVec2.x * Math.cos(yRadian) + endVec2.y * Math.sin(yRadian);
  Z = -endVec2.x * Math.sin(yRadian) + endVec2.y * Math.cos(yRadian);
  endVec2.x = X;
  endVec2.y = Z;

  let rectLeftTopPoint = new Vec2(lx, ty);
  let rectRightTopPoint = new Vec2(rx, ty);
  let rectLeftBottomPoint = new Vec2(lx, by);
  let rectRightBottomPoint = new Vec2(rx, by);

  let isCollision = segIntersectsSeg(startVec2, endVec2, rectLeftTopPoint, rectRightBottomPoint) ||
                    segIntersectsSeg(startVec2, endVec2, rectLeftBottomPoint, rectRightTopPoint)
  

  
  // console.log('wayway dis to end-point-0 : ', MathUtil.GetDistance(startVec2.x, startVec2.y, rectEndPoints[0][0], rectEndPoints[0][1]));
  // console.log('wayway dis to end-point-1 : ', MathUtil.GetDistance(startVec2.x, startVec2.y, rectEndPoints[1][0], rectEndPoints[1][1]));
  // console.log('wayway dis to end-point-2 : ', MathUtil.GetDistance(startVec2.x, startVec2.y, rectEndPoints[2][0], rectEndPoints[2][1]));
  // console.log('wayway dis to end-point-3 : ', MathUtil.GetDistance(startVec2.x, startVec2.y, rectEndPoints[3][0], rectEndPoints[3][1]));



  // let l = Math.sqrt()
  // let alpha2 = nodeRotation.y;
  // let alpah1 = Math.atan2(_half_h, _half_w);
  // console.log('alpha1 : ', alpah1);

  // points after rotation
  // lx = lx

  // console.log('is seg cross rect : ', isCollision);

  return isCollision;
  
}

// iro add
export function findAvailableNearPathWayNodes(curRenderPos : Vec3) {

  let pathwayNodes = BattleManager.Instance.PathwayNodes.children;
  let nearPathNodes = [];
  let availableNearPathNodesIds = [];
  // let pos0 = new Vec3();
  // nodes[0].getWorldPosition(pos0);
  // let pos1 = nodes[0]
  // nodes[1].getWorldPosition(pos1);

  let curLogicPos = new Vec3();
  LogicRenderConvert.RenderToLogic_TwoVec3(curLogicPos, curRenderPos);
  let curPosVec2 = new Vec2(curLogicPos.x, curLogicPos.z);


  for (let i = 0; i < pathwayNodes.length; i++) {
    const pathNode = pathwayNodes[i];
    let dis = MathUtil.GetDistance(curRenderPos.x, curRenderPos.z, pathNode.worldPosition.x, pathNode.worldPosition.z);
    if (dis < 7) {
      nearPathNodes.push(pathNode);
    }
  }

  for (let i = 0; i < nearPathNodes.length; i++) {
    const pathNode = nearPathNodes[i];
    let pathNodePosVec3 = new Vec3();
    pathNode.getWorldPosition(pathNodePosVec3);
    LogicRenderConvert.RenderToLogic_Vec3(pathNodePosVec3);
    let desPosVec2 = new Vec2(pathNodePosVec3.x, pathNodePosVec3.z);

    if (!isSegCrossCollider(curPosVec2, desPosVec2)) {
      availableNearPathNodesIds.push(pathNode.getComponent(PathwayNode).ID);
    }
  }

  return availableNearPathNodesIds;
}

/**
 * Check given segment is cross collider nodes
 * @param startPosVec2 logic position
 * @param endPosVec2 logic position
 */
export function isSegCrossCollider(startPosVec2, endPosVec2) {
  let rectObstaclesNodes = BattleManager.Instance.RectObstaclesNode.children;
  for (let j = 0; j < rectObstaclesNodes.length; j++) {
    const colliderNode = rectObstaclesNodes[j];
    if (isSegCrossRect([startPosVec2, endPosVec2], colliderNode)) {
      return true;
    }
  }
  return false;
}
// iro end


// Graph class with adjacency list representation

/**
 * 
 * @param startPoint render position
 * @param endPoint render position
 * @returns 
 */
export function findOptimalPath(startPoint : Vec3, endPoint : Vec3){
  const points = [];
  const connections = [];

  const startPos: any = {
      id: 0, // Unique ID
      x: startPoint.x,
      y: startPoint.z
    };
  points.push(startPos);
  let availableNearPathNodeIds = findAvailableNearPathWayNodes(startPoint);
  availableNearPathNodeIds.forEach(id => {
    const startPointConnections : any = {
      fromId: startPos.id,
      toId: id
  }
    connections.push(startPointConnections);
  });
  if (availableNearPathNodeIds.length == 0) {
    // TipsManager.Instance.showTips('AAAAAA AAA PathNodeA AAA AAAA.');
  }
  
  let triggerNodes = BattleManager.Instance.PathwayNodes.children;
  for(let i=0;i<triggerNodes.length;i++){
      let triggerNode = triggerNodes[i];
      let triggerNodeRender: Vec3 = new Vec3();
      triggerNode.getWorldPosition(triggerNodeRender);
      let triggerNodeScript = triggerNode.getComponent(PathwayNode);
      const newPoint: any = {
          id: triggerNodeScript.ID, // Unique ID
          x: triggerNodeRender.x,
          y: triggerNodeRender.z
          };
      points.push(newPoint);
      for(let j = 0;j!=i && j<triggerNodes.length;j++){
          let anotherNode = triggerNodes[j];
          if(triggerNodeScript.bluewayLeftArr.includes(anotherNode)){
              const newConnection : any = {
                  fromId: triggerNodeScript.ID,
                  toId: anotherNode.getComponent(PathwayNode).ID
              }
              connections.push(newConnection);
          }
      }
  }
  
  const endPos: any = {
    id: -1, // Unique ID
    x: endPoint.x,
    y: endPoint.z
  };
  points.push(endPos);
  availableNearPathNodeIds = findAvailableNearPathWayNodes(endPoint);
  availableNearPathNodeIds.forEach(id => {
    const endPointConnections : any = {
      fromId: endPos.id,
      toId: id
  }
    connections.push(endPointConnections);
  });
  if (availableNearPathNodeIds.length == 0) {
    // TipsManager.Instance.showTips('AAA AAA AAA PathNodeA AAA AAAA.');
  }


  const finder = new FindAIOptimalPathUtil(points, connections);

  try {
      // Find shortest path
      const result = finder.findShortestPath(startPos.id, endPos.id);
      
      if (result) {
        console.log(`Shortest path from point ${startPos.id} to point ${endPos.id}:`);
        console.log("Path:", result.path.join(' -> '));
        console.log("Total distance:", result.distance.toFixed(2));
        return result.path;
      } else {
        console.log("No path found between start and end points");
        return [];
      }
      
  } catch (error) {
      console.error(error.message);
  }

  return [];

// Display current connections
// finder.printConnections();
}
     
// // Graph class with adjacency list representation
// export function findOptimalPath(startId:number, endId: number){
//   const points = [];
//   const connections = [];
  
//   let triggerNodes = BattleManager.Instance.PathwayNodes.children;
//   for(let i=0;i<triggerNodes.length;i++){
//       let triggerNode = triggerNodes[i];
//       let triggerNodeRender: Vec3 = new Vec3();
//       triggerNode.getWorldPosition(triggerNodeRender);
//       let triggerNodeScript = triggerNode.getComponent(PathwayNode);
//       const newPoint: any = {
//           id: triggerNodeScript.ID, // Unique ID
//           x: triggerNodeRender.x,
//           y: triggerNodeRender.z
//           };
//       points.push(newPoint);
//       for(let j = 0;j!=i && j<triggerNodes.length;j++){
//           let anotherNode = triggerNodes[j];
//           if(triggerNodeScript.bluewayLeftArr.includes(anotherNode)){
//               const newConnection : any = {
//                   fromId: triggerNodeScript.ID,
//                   toId: anotherNode.getComponent(PathwayNode).ID
//               }
//               connections.push(newConnection);
//           }
//       }
//   }
//   const finder = new FindAIOptimalPathUtil(points, connections);

//   try {
//       // Find shortest path
//       const result = finder.findShortestPath(startId, endId);
      
//       if (result) {
//       console.log(`Shortest path from point ${startId} to point ${endId}:`);
//       console.log("Path:", result.path.join(' -> '));
//       console.log("Total distance:", result.distance.toFixed(2));
//       } else {
//       console.log("No path found between start and end points");
//       }
      
//   } catch (error) {
//       console.error(error.message);
//   }

// // Display current connections
// // finder.printConnections();
// }


export class FindAIOptimalPathUtil {
    private points: Map<number, Point>;
  private connections: Set<string>;
  private adjacencyList: Map<number, {id: number; distance: number}[]>;

  constructor(points: Point[], connections: Connection[]) {
    this.points = new Map();
    this.connections = new Set();
    this.adjacencyList = new Map();

    // Initialize points
    for (const point of points) {
      this.points.set(point.id, point);
    }

    // Build connection set and adjacency list
    for (const conn of connections) {
      const key = `${conn.fromId}-${conn.toId}`;
      this.connections.add(key);
      
      if (!this.adjacencyList.has(conn.fromId)) {
        this.adjacencyList.set(conn.fromId, []);
      }
      if (!this.adjacencyList.has(conn.toId)) {
        this.adjacencyList.set(conn.toId, []);
      }

      // Add bidirectional connections
      const fromPoint = points.find(p => p.id === conn.fromId);
      const toPoint = points.find(p => p.id === conn.toId);
      if (fromPoint && toPoint) {
        const distance = this.calculateDistance(fromPoint, toPoint);
        this.adjacencyList.get(conn.fromId)!.push({id: conn.toId, distance});
        this.adjacencyList.get(conn.toId)!.push({id: conn.fromId, distance});
      }
    }

    // Validate connections - each point should connect to more than 2 but not all
    this.validateConnections();
  }

  private validateConnections(): void {
    for (const [pointId] of this.points.entries()) {
      const neighbors = this.getNeighbors(pointId);
    //   if (neighbors.length < 2) {
    //     throw new Error(`Point ${pointId} has less than 2 connections`);
    //   }
      
      // Ensure not all points are connected to this point
      const totalPoints = this.points.size;
      if (neighbors.length >= totalPoints - 1) {
        throw new Error(`Point ${pointId} connects to almost all other points`);
      }
    }
  }

  private getNeighbors(pointId: number): {id: number; distance: number}[] {
    return this.adjacencyList.get(pointId) || [];
  }

  private calculateDistance(p1: Point, p2: Point): number {
    return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
  }

  findShortestPath(startId: number, endId: number): {path: number[]; distance: number} | null {
    if (!this.points.has(startId) || !this.points.has(endId)) {
      throw new Error("Start or end point not found");
    }

    const distances = new Map<number, number>();
    const previous = new Map<number, number | null>();
    const unvisited = new Set<number>();

    // Initialize
    for (const [id] of this.points.entries()) {
      distances.set(id, id === startId ? 0 : Infinity);
      previous.set(id, null);
      unvisited.add(id);
    }

    while (unvisited.size > 0) {
      // Find minimum distance node
      let minDistance = Infinity;
      let currentId: number | null = null;

      for (const id of unvisited) {
        const dist = distances.get(id)!;
        if (dist < minDistance) {
          minDistance = dist;
          currentId = id;
        }
      }

      if (currentId === null || minDistance === Infinity) break;

      // Remove from unvisited
      unvisited.delete(currentId);

      // Early exit condition
      if (currentId === endId) break;

      // Check neighbors
      for (const {id: neighborId, distance} of this.getNeighbors(currentId)) {
        if (!unvisited.has(neighborId)) continue;

        const altDistance = distances.get(currentId)! + distance;
        if (altDistance < distances.get(neighborId)!) {
          distances.set(neighborId, altDistance);
          previous.set(neighborId, currentId);
        }
      }
    }

    // Reconstruct path
    if (distances.get(endId)! === Infinity) {
      return null; // No path found
    }

    const path: number[] = [];
    let currentId: number | null = endId;
    
    while (currentId !== null) {
      path.unshift(currentId);
      currentId = previous.get(currentId) || null;
    }

    return {
      path,
      distance: distances.get(endId)!
    };
  }

  // Utility function to print connections
  printConnections(): void {
    console.log("Current connections:");
    for (const [id, neighbors] of this.adjacencyList.entries()) {
      const neighborIds = neighbors.map(n => n.id);
      console.log(`Point ${id} connects to: [${neighborIds.join(', ')}]`);
    }
  }
}

interface Point {
  id: number;
  x: number;
  y: number;
}

interface Connection {
  fromId: number;
  toId: number;
}