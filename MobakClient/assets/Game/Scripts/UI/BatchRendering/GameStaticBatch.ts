import { _decorator, Component, Node, BatchingUtility } from 'cc';
const { ccclass, property } = _decorator;

/**
 * 静态合批
 */
@ccclass('GameStaticBatch')
export class GameStaticBatch extends Component {
    
    onLoad(){
       BatchingUtility.batchStaticModel(this.node, this.node);
    }
}


