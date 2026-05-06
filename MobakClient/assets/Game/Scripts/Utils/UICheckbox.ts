import { _decorator, Component, instantiate, Label, Node } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('UICheckbox')
export class UICheckbox extends Component {
    
    @property(Node)
    private mActiveNode: Node = null as any as Node;

    @property(Label)
    private mNameLabel: Label = null;

    private func?: any;

    public init( status, callback): void {
        // this.mNameLabel.string = name;
        this.mActiveNode.active = (status == 1);
        this.func = callback;
    }

    start() {
    }

    update(deltaTime: number) {
        
    }

    public getStatus(): any {
        return this.mActiveNode.active;
    }
    
    public setStatus(status?: any) {
        this.mActiveNode.active = status;
    }

    /**
     * onStatusChanged
     */
    // added and completed by vincent at 2025/09/19
    private onStatusChanged() {
        this.mActiveNode.active = !this.mActiveNode.active;
        if(this.func) {
            this.func(this.mActiveNode.active);
        }
        
     }

    public isChecked() {
        return this.mActiveNode.active;
    }
}


