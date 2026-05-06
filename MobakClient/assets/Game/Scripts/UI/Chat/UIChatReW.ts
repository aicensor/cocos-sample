import { _decorator, Component, instantiate, Label, Node, RichText, sys } from 'cc';
import { TabView } from '../Common/TabView/TabView';
import List from '../Common/ScrollView/List';
import { Constant } from 'db://assets/Scripts/Utils/Constant';
import { TipsManager } from '../TipsManager';
import { Util } from '../../Utils/Util';

const { ccclass, property } = _decorator;

// Added by vincent
@ccclass('UIChatReW')
export class UIChatReW extends Component {
    @property(List)
    private chatWordList = null as unknown as List;
    @property(Node)
    public listMain: Node = null as unknown as Node;
    @property(TabView)
    public tab: TabView = null as unknown as TabView;

    @property(Node)
    public uiChatReWItem: Node = null;

    @property(RichText)
    public mChatContent: RichText = null as unknown as RichText;

    public selectedIndex: number = 0;  //选择索引
    private tabIndex: number = -1;  //选择的tab索引

    private closeFunc?: any;

    private mChatDataList: any = [];

    private mChatIdArray: Array<Number> = [];

    onLoad() {
        this.tab.owner = this;
        this.LoadList();
        this.mChatContent.maxWidth = 500;
    }

    public init(chatstring: string, chatIdArray: [], callback: any): void {
        this.closeFunc = callback;
        if(this.mChatDataList.length > 0) {
            for (let i = 0; i < chatIdArray.length; i++) {
                let str = '';
                const item = chatIdArray[i];
                if(item > this.mChatDataList.length) {
                    str = Util.getChatContent("[" + (item - this.mChatDataList.length) + "]", -1);
                } else {
                    for (let j = 0; j < this.mChatDataList.length; j++) {
                        if( item == this.mChatDataList[j].id ) {
                            this.mChatIdArray.push(item);
                            this.mChatContent.string += this.mChatDataList[j].content;
                        }
                    }
                }
            }
        }
        if(callback != null){
        }
    }

    // Added by vincent at 2025/09/17
    private LoadList(): void{
        this.listMain.removeAllChildren();
        var chatData = sys.localStorage.getItem(Constant.CHAT_LIST);
        var chatDataList = [];
        if(chatData != null)chatDataList = JSON.parse(chatData);
        this.mChatDataList = chatDataList;
        for(let i = 0; i < chatDataList.length; i++){
            var item = instantiate(this.uiChatReWItem);
            item.children[0].getComponent(Label).string = chatDataList[i].content;
            item.children[1].getComponent(Label).string = i + "";
            this.listMain.addChild(item);
        }
    }
    // Added by vincent at 2025/09/17
    onEnable() {
    }
    // Added by vincent at 2025/09/17
    start() {

    }
    // Added by vincent at 2025/09/17
    update(deltaTime: number) {
        
    }

    /**
        * modified by vincent at 2025/09/17
        */
    private InitReservedWords() {
        if (this.tabIndex == 0) {
            this.chatWordList.numItems = 2;
        } else if (this.tabIndex == 1){
            this.chatWordList.numItems = 3;
        } else if (this.tabIndex == 2){
            this.chatWordList.numItems = 4;
        } 
    }

    /**
    * 切换选择
    * @param param 索引
    */
    public RefreshUI() {
        this.InitReservedWords();
    }

    onDestroy(){
        //console.log('onDestroy')
    }
    // Added by kky1106 at 2025/09/17
    private OnClickItem(event?:any, args?:any): void {
        var targetNode = event.target;
        if(targetNode != null){
            var message = targetNode.children[0].getComponent(Label).string;
            var id = targetNode.children[1].getComponent(Label).string;
            //console.log("id==================", id);
            if(this.mChatIdArray.length < 4) {
                this.mChatContent.string += message + " ";
                this.mChatIdArray.push(parseInt(id) + 1);
            } 
        }
    }
    // Added by vincent at 2025/09/17
    onCloseClick() {
        this.node.parent = null;
    }

    onConfirmClick() {
        this.closeFunc(this.mChatContent.string, this.mChatIdArray);
    }

    onDeleteClick() {
        this.mChatContent.string = "";
        this.mChatIdArray.pop();
        for (let index = 0; index < this.mChatIdArray.length; index++) {
            let item = this.mChatDataList.filter((x)=> {
                return this.mChatIdArray[index] == x.id;
            })

            if( item[0].content ) {
                this.mChatContent.string += item[0].content;
            }
        }
    }

}

/*
 1.
    this.node.addChild(child);
    child.parent = this.node;
    find("UIRoom") = node; // UIRoomA AA nodeA AA AAA AAA.
    A: child.parent = find("UIRoom");

    2. 
*/

