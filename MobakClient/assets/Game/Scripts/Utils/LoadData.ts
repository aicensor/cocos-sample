// 加载数据定义

export enum LoadType {
    Gui,
    Gui_two,
    Json,
    Text,
    Prefab,
    Atlas,
    Dir,
    Boundle,
}

export default class LoadData {
    type: LoadType;
    url: string;
    info: string;
    constructor(type: LoadType, url: string, info: string) {
        this.type = type;
        this.url = url;
        this.info = info;
    }
}