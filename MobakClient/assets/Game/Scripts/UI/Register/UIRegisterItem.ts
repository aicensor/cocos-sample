import { _decorator, Component, EditBox, Label, Node, sys } from 'cc';
import { UserService } from '../../Services/UserService';
const { ccclass, property } = _decorator;

/*
    added by vincent at 2025/09/18
*/
@ccclass('UIRegisterItem')
export class UIRegisterItem extends Component {
    @property(EditBox)
    private mEditBox:EditBox;
    @property(Node)
    private mNameLabel:Node;
    private str: string;

    start() {
        this.str = this.mEditBox.string;
    }
    update(deltaTime: number) {
                
    }
    
    private onClickLable(): void{      
        this.mNameLabel.active = false;
        if( this.node.name != "userGender") {
            this.mEditBox.focus();
        }
        
    }

    private onTextChanged(): void{
        if(this.mEditBox.string.length == 0) this.mNameLabel.active = true;
        else this.mNameLabel.active = false;
    }

    public getValue() {
        return this.mEditBox.string;
    }


    private onEditended() {
        if (this.mEditBox.string.length == 0)  this.mEditBox.string = this.str;
        if(this.node.name == "userId") {
            sys.localStorage.setItem("userName", this.mEditBox.string);
        } else if( this.node.name == "userPassword" ) {
            sys.localStorage.setItem("passWord", this.mEditBox.string);
        }
    }

    public setValue(val: any) {
        try {
            if(val) {
                this.mEditBox.string = val;
            }
        } catch (error) {
            //console.log("UiRegisterItem:setValue()", error);
        }
    }
}


