import { Sequelize } from "sequelize"

//Comente essa instrução de conexão
export const conn = new Sequelize({
    dialect: 'sqlite',
    storage: './database.sqlite',
    logging: false
})

