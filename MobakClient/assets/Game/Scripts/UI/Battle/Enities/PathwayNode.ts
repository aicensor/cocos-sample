import { _decorator, CCInteger, Component, Node } from "cc";
const { ccclass, property } = _decorator

@ccclass('PathwayNode')
export class PathwayNode extends Component {
    @property({
            type: CCInteger,
            range: [0, 999999999, 1]
    })
    public ID: number;
    
    @property({
        type: [Node],
        tooltip: 'AA AA AA AAAA AAAAAA'
    })
    public bluewayLeftArr:Array<Node> = [];
    @property({
        type: [Node],
        tooltip: 'AA AA AA AAAA AAAAAA'
    })
    public bluewayMiddleArr:Array<Node> = [];
    @property({
        type: [Node],
        tooltip: 'AA AA AA AAAA AAAAAA'
    })
    public bluewayRightArr:Array<Node> = [];
    @property({
        type: [Node],
        tooltip: 'AA AA AA AAAA AAAAAA'
    })
    public redwayLeftArr:Array<Node> = [];
    @property({
        type: [Node],
        tooltip: 'AA AA AA AAAA AAAAAA'
    })
    public redwayMiddleArr:Array<Node> = [];
    @property({
        type: [Node],
        tooltip: 'AA AA AA AAAA AAAAAA'
    })
    public redwayRightArr:Array<Node> = [];

    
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
