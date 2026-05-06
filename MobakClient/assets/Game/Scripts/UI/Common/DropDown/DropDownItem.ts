import { _decorator, Component, Node, Label } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('DropDownItem')
export class DropDownItem extends Component {

    @property(Label)
    public mNameLabel: Label;

    @property(Node)
    private mDirectionNode: Node;

    public mDirection = 1;

    Init (name: string, changeDirection: boolean) {
        this.mNameLabel.string = name;   
        if(changeDirection)this.changeDirection(); 
    }

    Init1 (name: string, direction: number) {
        this.mNameLabel.string = name;   
        this.mDirection = direction;
        if(this.mDirection == 0){
            this.mDirectionNode.setScale(1, -1, 1);
        }else{
            this.mDirectionNode.setScale(1, 1, 1);
            
        }
    }

    changeDirection (){
        this.mDirection = (this.mDirection + 1)%2;
        if(this.mDirection == 0){
            this.mDirectionNode.setScale(1, -1, 1);
        }else{
            this.mDirectionNode.setScale(1, 1, 1);
            
        }
    }

    getName (){
        return this.mNameLabel.string + "_" + this.mDirection; 
    }
}


