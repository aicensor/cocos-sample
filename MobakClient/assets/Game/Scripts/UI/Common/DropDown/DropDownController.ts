import { _decorator, Component, Node, instantiate, Label, Layout } from 'cc';
import { DropDownItem } from './DropDownItem';
const { ccclass, property } = _decorator;

/*
    @Author: kky1106
    @Created At: 2025.11.5.
    @Description: AAA DropDownComponent
*/
@ccclass('DropDownController')
export class DropDownController extends Component {

    @property(Node)
    private mOptionNode: Node;

    @property(Node)
    private mOptionItem: Node;

    @property(Node)
    private mResultNode: Node;

    private mOptions: any[]; 
    
    private mCallBack: Function;

    private mContext: any;

    Init(options: any[], context: any, callback: Function){
        console.log("===Init===");

        this.mOptions = options;
        this.remakeListNode();
        this.mResultNode.getComponent(DropDownItem).Init(this.mOptions[0], false); 

        this.mCallBack = callback;
        this.mContext = context;
    }

    remakeListNode (){
        console.log("===remakeListNode===");

        this.mOptionNode.removeAllChildren();
        for(let i = 0; i < this.mOptions.length; i++){
            let item = instantiate(this.mOptionItem);
            item.active = true;
            let script = item.getComponent(DropDownItem);         
            script.Init(this.mOptions[i], i == 0);       
            this.mOptionNode.addChild(item);
        }
    }

    OnClickDropDown (event: any) {
        console.log("===onClickDropDown===");

        this.mOptionNode.active = !this.mOptionNode.active;
        if(this.mOptionNode.active){
            this.mContext.showBackPanel();
        }
    }

    OnClickItem (event: any){
        let script = event.target.getComponent(DropDownItem);
        console.log("===OnClickItem===" + script.getName());

        this.mOptionNode.active = false;
        if(this.mCallBack)this.mCallBack(this.mContext, script.getName());
        
        this.mResultNode.getComponent(DropDownItem).Init1(script.mNameLabel.string, script.mDirection);        
        this.refreshList(script.mNameLabel.string);        
    }

    async refreshList (selected: string) {        
        let k = -1;   
        for(var i = 0; i < this.mOptions.length; i++){                    
            if(this.mOptions[i] === selected){
                k = i;
                break;
            }
        }
        // this.mOptionNode.children[0].children[0].getComponent(Label).string = selected;
        console.log("===refreshList===" + k)
        if(k >= 0){
            // let temp = this.mOptions[0];
            // this.mOptions[0] = selected;
            // this.mOptions[k] = temp;

            // //console.log("===refreshList===" + this.mOptions);

            // // this.remakeListNode();
            // this.updateDropDownList();

            // modify by iro        start-----------------------------------------------
            // let script_0 = this.mOptionNode.children[0].getComponent(DropDownItem);    
            // let script_k = this.mOptionNode.children[k].getComponent(DropDownItem);      
            // let direction = script_k.mDirection;
            // script_0.Init1(selected, (direction+1)%2);
            // script_k.Init1(script_0.mNameLabel.string, script_0.mDirection);
            
            let script_k = this.mOptionNode.children[k].getComponent(DropDownItem);      
            let direction = script_k.mDirection;
            script_k.Init1(script_k.mNameLabel.string, (direction+1)%2);
            //------------------------------------------------------------------------end
        }       
    }

    async updateDropDownList (){
        console.log("===updateDropDownList===")

        for(let i = 0; i < this.mOptionNode.children.length; i++){
            let script = this.mOptionNode.children[i].getComponent(DropDownItem);         
            script.Init(this.mOptions[i], i == 0);               
        }
    }

    public dropUp (){
        console.log("===dropUp===")

        this.mOptionNode.active = false;
    }
}


