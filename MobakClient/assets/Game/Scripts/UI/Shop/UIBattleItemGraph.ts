/**
 * ItemGraph.ts – Draws an item‑combination tree.
 * Works on Cocos Creator 2.x and 3.x.
 */

import {
    _decorator, Component, Node, Sprite, SpriteFrame,
    Label, Graphics, Color,
    UITransform
} from 'cc';
import { LoadResUtil } from 'db://assets/Scripts/Utils/LoadResUtil';
const { ccclass, property } = _decorator;

// -------------------------------------------------------------------
// 1️⃣  Data structures
// -------------------------------------------------------------------
export interface ItemDefine {
    id: number;                  // e.g. 10, 3, 2 …
    name?: string;
    iconPath?: string;           // path to the sprite frame (optional)
    recipe?: number[];           // ids of items that combine into this one
}

// Example map – replace or extend with your real data.
const ITEMS: Record<number, ItemDefine> = {
    1: { id: 1, name: 'Stone', iconPath: 'attStone1' },
    2: { id: 2, name: 'Crystal', iconPath: 'cdStone_1' },

    // 3 is a composite of 1 & 2
    3: {
        id: 3, name: 'Shard', iconPath: 'criStone_1',
        recipe: [1, 2]
    },

    5: { id: 5, name: 'Essence', iconPath: 'defStone1_1' },

    // 10 is a composite of 3 & 5
    10: {
        id: 10, name: 'Blade of Dawn',
        iconPath: 'hpStone_1',
        recipe: [3, 5]
    },
};

// -------------------------------------------------------------------
// 2️⃣  Helper functions (inside the component for brevity)
// -------------------------------------------------------------------
function getSpriteFrameById(id: number,
    spriteFrames: SpriteFrame[]): SpriteFrame | null {
    return spriteFrames[id] ?? null;   // array index == item ID
}

/**
* Recursively builds a tree of Node objects.
* Returns {width, node} where width is the pixel width of all leaf nodes.
*/
function layoutTree(id: number,
    spriteFrames: SpriteFrame[],
    stepY: number): { width: number; node: Node } {
    const item = ITEMS[id];
    const childrenIds = item.recipe ?? [];

    // ---------- create node for this item ----------
    const node = new Node(`item-${id}`);
    const spr = node.addComponent(Sprite);
    // spr.spriteFrame = getSpriteFrameById(id, spriteFrames);
    spr.spriteFrame = LoadResUtil.getPictures(item.iconPath);
    spr.getComponent(UITransform).width = 30;
    spr.getComponent(UITransform).height = 30;
    // Size of the icon (needed for placing the label)
    let w = 0, h = 0;
    if (spr.spriteFrame) {
        const sz = spr.spriteFrame.getOriginalSize();
        //    w = sz.width;
        //    h = sz.height;
        w = 30;
        h = 30;
    }

    // Label with the numeric ID
    const lbl = node.addComponent(Label);
    lbl.string = `${id}`;
    lbl.node.setPosition(0, -(h / 2 + 10));

    // ---------- leaf node ----------
    if (childrenIds.length === 0) {
        return { width: w, node };
    }

    // ---------- internal node ----------
    const childNodes: Node[] = [];
    let totalWidth = 0;
    for (const cid of childrenIds) {
        const res = layoutTree(cid, spriteFrames, stepY);
        childNodes.push(res.node);
        totalWidth += res.width;
    }

    // Position this node according to its depth
    const depth = 0;                // root depth – we always call from the top level
    node.setPosition(0, -depth * stepY);

    // let graphNode = new Node();
    // graphNode.addComponent(Graphics);
    // node.addChild(graphNode);
    // Spread children horizontally under this node
    let offsetX = -totalWidth / 2;
    for (const child of childNodes) {
        // **Important** – use addChild() instead of setParent()
        node.addChild(child);
        child.setPosition(offsetX + child.width / 2, -(depth + 1) * stepY);
        offsetX += child.width;
    }

    return { width: totalWidth, node };
}

/**
* Draws straight lines from a parent to each of its children.
*/
function drawConnections(parentNode: Node,
    spriteFrames: SpriteFrame[],
    stepY: number,
    graphics: Graphics,
    iconSize: number): void {
    console.log('draw graph');
    // parentNode.addComponent(Graphics);
    let graphNode = new Node();
    graphNode.addComponent(Graphics);
    parentNode.addChild(graphNode);
    const g =graphNode.getComponent(Graphics);
    // let g = graphics;
    g.lineWidth = 10;
    g.strokeColor = new Color(200, 200, 200);   // light gray

    const childrenIds = ITEMS[parentNode.name.split('-')[1]].recipe ?? [];
    for (const cid of childrenIds) {
        const child = parentNode.getChildByName(`item-${cid}`);
        if (!child) continue;
        g.moveTo(0, -15);
        // g.moveTo(parentNode.getPosition().x, parentNode.getPosition().y);
        console.log('move start point to ', parentNode.getPosition().x,  ' ', parentNode.getPosition().y);

        g.lineTo(child.getPosition().x, child.getPosition().y + 15);
        console.log('draw line to ', child.getPosition().x,  ' ', child.getPosition().y);
    }
    g.stroke();
    // g.fill();

    // Attach the Graphics node under the same root that holds all item nodes
    // parentNode.addChild(graphNode);   // <-- works on both 2.x & 3.x
}

// -------------------------------------------------------------------
// 3️⃣  Main component
// -------------------------------------------------------------------
@ccclass('ItemGraph')
export class ItemGraph extends Component {
    /** SpriteFrames indexed by item ID (index = ID). */
    @property({ type: SpriteFrame })
    spriteFrames: SpriteFrame[] = [];
    @property(Graphics)
    graphics: Graphics;

    /** Distance in pixels between two vertical levels. */
    @property
    stepY: number = 120;

    iconSize: number = 30;

    // -----------------------------------------------------------------
    // Lifecycle hook – build the tree once when the node is added
    // -----------------------------------------------------------------
    onLoad() {
        this.buildTree();
    }

    /**
    * Builds the whole graph starting from a root ID (default 10).
    */
    private buildTree(rootId: number = 10): void {
        const { node } = layoutTree(rootId, this.spriteFrames, this.stepY);

        // Attach the top‑level node to this component’s node
        this.node.addChild(node);

        // Center the whole graph horizontally (optional)
        this.node.setPosition(-node.width / 2, 0);

        // Draw all connecting lines recursively
        this.drawConnectionsRecursive(node, this.graphics);
    }

    private drawConnectionsRecursive(parentNode: Node, graphics: Graphics): void {
        const childrenIds = ITEMS[parentNode.name.split('-')[1]].recipe ?? [];
        console.log('childrend ids length : ', childrenIds.length);
        if (!childrenIds.length) return;

        // First draw the lines from parent to its immediate children
        drawConnections(parentNode,
            this.spriteFrames,
            this.stepY, graphics);

        // Then recurse into each child
        for (const cid of childrenIds) {
            const child = parentNode.getChildByName(`item-${cid}`);
            if (child) this.drawConnectionsRecursive(child, graphics);
        }
    }
}
