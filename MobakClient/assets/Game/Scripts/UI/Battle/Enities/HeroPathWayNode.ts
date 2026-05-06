import { _decorator, CCInteger, Component, Node } from "cc";
const { ccclass, property } = _decorator

@ccclass('HeroPathWayNode')
export class HeroPathWayNode extends Component {
    @property({
            type: CCInteger,
            range: [0, 999999999, 1],
            tooltip: '0 : AAAA AAA, 1 : AAA A, 2 : AAAA AAAA'

    })
    public roadType: number;
    
    @property({
        type: [Node],
        tooltip: 'AAAA AAAA'
    })
    public wayNodesArr:Array<Node> = [];

    @property({
        type: [Node],
        tooltip: 'AAAAA AA AAAA AAAA A'
    })
    public defaultPosNode :Array<Node> = [];
}
