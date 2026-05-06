import { _decorator, Component, Node, UITransform, Layout, CCFloat } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('NodeChildNodeCenter')
export class NodeChildNodeCenter extends Component {

    @property(CCFloat)
    public spacing:number=0;

    start() {
        this.contentToCenter(this.node);
    }

    update(deltaTime: number) {
       
    }

    private contentToCenter = (node: Node) => {
        if(node.children.length > 0){
            let item = node.children[0];
            let uiTransform = item.getComponent(UITransform);
            let sumWidth = (uiTransform.width + this.spacing)  * (node.children.length - 1);
            
            let startX = sumWidth / 2;
            let w = uiTransform.width + this.spacing;
            node.children.forEach((item,index) => {
                let x = -startX + (w * index);
                item.setPosition(x, item.position.y, item.position.z);
                //console.log('x='+x)
            });
        }
    }
}


