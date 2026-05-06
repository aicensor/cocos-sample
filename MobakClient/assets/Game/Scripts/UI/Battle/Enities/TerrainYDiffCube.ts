import { _decorator, CCInteger, Component, Node, CCFloat } from "cc";
const { ccclass, property } = _decorator

@ccclass('TerrainYDiffCube')
export class TerrainYDiffCube extends Component {
    @property({
            type: CCFloat,
            // range: [0, 999999999, 1]
    })
    public YPos: number;
    
    // @property({
    //     type: [Node],
    //     tooltip: 'AA AA AA AAAA AAAAAA'
    // })
    // public bluewayLeftArrLowHp:Array<Node> = [];
    // @property({
    //     type: [Node],
    //     tooltip: 'AA AA AA AAAA AAAAAA'
    // })
    // public bluewayMiddleArrLowHp:Array<Node> = [];
    // @property({
    //     type: [Node],
    //     tooltip: 'AA AA AA AAAA AAAAAA'
    // })
    // public bluewayRightArrLowHp:Array<Node> = [];
    // @property({
    //     type: [Node],
    //     tooltip: 'AA AA AA AAAA AAAAAA'
    // })
    // public redwayLeftArrLowHp:Array<Node> = [];
    // @property({
    //     type: [Node],
    //     tooltip: 'AA AA AA AAAA AAAAAA'
    // })
    // public redwayMiddleArrLowHp:Array<Node> = [];
    // @property({
    //     type: [Node],
    //     tooltip: 'AA AA AA AAAA AAAAAA'
    // })
    // public redwayRightArrLowHp:Array<Node> = [];

    // @property({
    //     type: [Node],
    //     tooltip: 'AA AA AA AAAA AAAAAA'
    // })
    // public roshanWayArr:Array<Node> = [];
}
